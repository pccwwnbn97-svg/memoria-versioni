/* Pagina «Argomenti» (in Studia): l'elenco degli argomenti di ogni esame, con le spunte.
   - Stesso elenco del profilo (u: [titolo, fonte, codice]): il codice resta quando rinomini, sposti o dividi.
   - Aggiungi, rinomina, sposta su/giù, dividi, unisci al successivo, togli; incolla un elenco o chiedi una proposta all'IA.
     Le modifiche restano in bozza: «Salva l'elenco» mostra cosa cambia, poi Applica / Annulla.
   - Spunta = un solo stato per argomento, valido ovunque (piano, calendario, profilo): prima di cambiarlo
     mostra l'effetto sul piano (prima → dopo) con Applica / Annulla.
   - A fine sessione chiede se l'argomento è finito («Sì» / «Non ancora»). */
(() => {
const PI = window.PIANO, A = window.ARGOMENTI;
if (!PI || !A) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NSP = window.NS_PROFILE || {};
const esamiP = () => (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => NSP.esami && NSP.esami[k]);
let K = '', bozza = null, sporca = false, anteprima = null;
// l'elenco salvato, con i codici (gli stessi che usa il piano: ARGOMENTI.assicura è deterministico)
const orig = () => A.assicura(K, (NSP.esami[K] && NSP.esami[K].u) || []);

// da un testo incollato: una riga per argomento; «titolo — fonte», «titolo | fonte» o «titolo (fonte)»
function leggiElenco(t) {
  return String(t || '').split(/\r?\n/).map(r => r.replace(/^\s*(?:[-*•·–]|\d+[.)]|[a-z][.)])\s+/i, '').trim()).filter(r => r && r.length <= 200)
    .map(r => { const m = /^(.*?)\s+(?:—|–|\||-{2}|::)\s+(.+)$/.exec(r) || /^(.*?)\s*\(([^()]+)\)\s*$/.exec(r); return m ? [m[1].trim(), m[2].trim()] : [r, '']; })
    .filter(x => x[0]).slice(0, 300);
}
// tiene i codici degli argomenti con lo stesso titolo (o fonte), ne dà di nuovi agli altri
function conCodici(nuovi, vecchi) {
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(), usati = new Set();
  const out = nuovi.map(([t, f]) => { const v = vecchi.find(x => !usati.has(x[2]) && norm(x[0]) === norm(t)); if (v) { usati.add(v[2]); return [t, f || v[1], v[2]]; } return [t, f]; });
  return A.assicura(K, out);
}
function differenze(prima, dopo) {
  const P = new Map(prima.map(x => [x[2], x])), D = new Map(dopo.filter(x => x[2]).map(x => [x[2], x]));
  const nuovi = dopo.filter(x => !x[2] || !P.has(x[2])).length, tolti = prima.filter(x => !D.has(x[2])).length;
  const rinominati = dopo.filter(x => P.has(x[2]) && P.get(x[2])[0] !== x[0]).length;
  const spostati = dopo.filter((x, i) => P.has(x[2]) && prima.findIndex(y => y[2] === x[2]) !== i).length;
  return { nuovi, tolti, rinominati, spostati };
}
const fatto = (id, uid) => PI.argStato(uid);
const idPiano = k => Object.keys(PI.E).find(id => id === k || PI.E[id].padre === k) || k;

function render() {
  const box = $('argPag'); if (!box) return;
  const L = esamiP();
  if (!L.length) { box.innerHTML = '<p class="small mut">Aggiungi un esame dalle Impostazioni per vedere i suoi argomenti.</p>'; return; }
  if (!K || !NSP.esami[K]) { K = L[0]; bozza = null; }
  const o0 = orig();
  if (!bozza) { bozza = o0.map(x => x.slice()); sporca = false; }
  const fatti = bozza.filter(x => x[2] && fatto(K, x[2])).length;
  box.innerHTML = `<div class="row argbar"><label class="small">Esame <select data-ak="1">${L.map(k => `<option value="${H(k)}"${k === K ? ' selected' : ''}>${H(NSP.esami[k].n)}</option>`).join('')}</select></label>
      <span class="small mut">${fatti} di ${bozza.length} fatti</span></div>
    <ol class="arglist">${bozza.map((x, i) => `<li data-ai="${i}"><label class="argck"><input type="checkbox" data-af="${H(x[2] || '')}"${x[2] && fatto(K, x[2]) ? ' checked' : ''}${x[2] && P0(x[2]) ? '' : ' disabled'} aria-label="Fatto: ${H(x[0])}"></label>
        <span class="argt"><b>${H(x[0])}</b>${x[1] ? ` <span class="small mut">${H(x[1])}</span>` : ''}</span>
        <span class="argops"><button type="button" class="lnk" data-op="su" aria-label="Sposta su: ${H(x[0])}"${i ? '' : ' disabled'}>↑</button><button type="button" class="lnk" data-op="giu" aria-label="Sposta giù: ${H(x[0])}"${i < bozza.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="lnk" data-op="rin">Rinomina</button><button type="button" class="lnk" data-op="div">Dividi</button>${i < bozza.length - 1 ? '<button type="button" class="lnk" data-op="uni">Unisci al successivo</button>' : ''}<button type="button" class="lnk" data-op="tog">Togli</button></span></li>`).join('')}</ol>
    <div class="row"><input id="argNuovo" placeholder="Nuovo argomento" aria-label="Nuovo argomento"><button type="button" class="btn" data-op="add">Aggiungi</button></div>
    <details><summary class="small">Incolla un elenco o chiedi una proposta</summary>
      <p class="small mut">Una riga per argomento; la fonte dopo un trattino lungo o una barra (es. «Il neurone — cap. 2»). Gli argomenti con lo stesso titolo tengono i loro progressi.</p>
      <textarea id="argIncolla" rows="5" placeholder="Titolo — fonte, uno per riga"></textarea>
      <div class="row"><button type="button" class="btn" data-op="incolla">Vedi l'anteprima</button><button type="button" class="btn" data-op="ia">Chiedi una proposta all'IA</button></div>
    </details>
    <div id="argAnt"></div>
    ${sporca ? `<div class="row"><button type="button" class="btn pri" data-op="salva">Salva l'elenco</button><button type="button" class="btn" data-op="annulla">Annulla le modifiche</button></div>` : ''}
    <p class="msg small" id="argMsg" aria-live="polite"></p>`;
  if (anteprima) mostraAnteprima();
}
// gli argomenti nuovi non hanno ancora un codice salvato: la spunta arriva dopo il salvataggio
const P0 = uid => orig().some(x => x[2] === uid);

function mostraAnteprima() {
  const box = $('argAnt'); if (!box || !anteprima) return;
  const { titolo, lista } = anteprima, d = differenze(bozza, lista);
  box.innerHTML = `<div class="ant"><p class="small"><b>${H(titolo)}</b></p><ol class="small">${lista.map(x => `<li>${H(x[0])}${x[1] ? ` <span class="mut">${H(x[1])}</span>` : ''}</li>`).join('')}</ol>
    <p class="small"><span>Nuovi: ${d.nuovi}</span> · <span>tolti: ${d.tolti}</span> · <span>rinominati: ${d.rinominati}</span></p>
    <div class="row"><button type="button" class="btn" data-ap="si">Applica</button><button type="button" class="btn" data-ap="no">Annulla</button></div></div>`;
}
function salva() {
  const prima = orig(), d = differenze(prima, bozza);
  const ant = $('argAnt');
  ant.innerHTML = `<div class="ant"><p class="small"><b>Salvo l'elenco di ${H(NSP.esami[K].n)}?</b></p>
    <p class="small"><span>Nuovi: ${d.nuovi}</span> · <span>tolti: ${d.tolti}</span> · <span>rinominati: ${d.rinominati}</span> · <span>spostati: ${d.spostati}</span></p>
    ${d.tolti ? '<p class="small warn">I progressi degli argomenti tolti restano nello storico, ma non sono più nel piano.</p>' : ''}
    <div class="row"><button type="button" class="btn" data-sv="si">Applica</button><button type="button" class="btn" data-sv="no">Annulla</button></div></div>`;
}
async function conferma() {
  const msg = $('argMsg');
  if (!(window.NS && window.NS.api) || (window.NS_INFO && window.NS_INFO.isExample)) { msg.textContent = 'Nel profilo d\'esempio l\'elenco non si salva: crea il tuo profilo dalle Impostazioni.'; return; }
  try {
    // argomenti uniti: i progressi di quello tolto passano a quello che resta
    const al = anteprimaAlias; anteprimaAlias = {};
    if (Object.keys(al).length) PI.applica(st => { Object.assign(st.alias, al); });
    await window.NS.api('setup/argomenti', { k: K, u: bozza });
    msg.textContent = 'Elenco salvato.';
    (window.nsRicarica || (() => location.reload()))();
  } catch (e) { msg.textContent = (e && e.message) || String(e); }
}
let anteprimaAlias = {};

document.addEventListener('change', e => {
  const t = e.target, box = $('argPag'); if (!box || !box.contains(t)) return;
  if (t.dataset.ak) { if (sporca && !confirm('Lasci le modifiche non salvate?')) { t.value = K; return; } K = t.value; bozza = null; anteprima = null; render(); return; }
  if (t.dataset.af != null && t.dataset.af) {
    const uid = t.dataset.af, v = t.checked, id = idPiano(K);
    t.checked = !v;   // cambia solo dopo Applica
    const x = bozza.find(y => y[2] === uid), li = t.closest('li');
    let r; try { r = PI.anteprima(st => { st.argFatti[uid] = v; }); } catch (er) { r = null; }
    const n = P => Object.entries(P.sess || {}).filter(([d, L]) => d >= PI.today() && L.some(s => s.id === id || (PI.E[s.id] && PI.E[s.id].padre === K))).length;
    const div = document.createElement('div'); div.className = 'ant';
    div.innerHTML = `<p class="small"><b>${v ? 'Segno «' + H(x[0]) + '» come fatto' : 'Rimetto «' + H(x[0]) + '» da fare'}</b>${r ? ` · <span>giorni di studio da oggi: ${n(r.prima)} → ${n(r.dopo)}</span>` : ''}</p>
      <div class="row"><button type="button" class="btn" data-ap="si">Applica</button><button type="button" class="btn" data-ap="no">Annulla</button></div>`;
    li.querySelectorAll('.ant').forEach(z => z.remove()); li.appendChild(div);
    div.onclick = ev => { const b = ev.target.closest('[data-ap]'); if (!b) return; ev.stopPropagation(); if (b.dataset.ap === 'si') PI.applica(st => { st.argFatti[uid] = v; }); div.remove(); render(); };
  }
});
document.addEventListener('click', async e => {
  const box = $('argPag'); if (!box || !box.contains(e.target)) return;
  const ap = e.target.closest('#argAnt [data-ap]');
  if (ap) { if (ap.dataset.ap === 'si' && anteprima) { bozza = anteprima.lista; sporca = true; } anteprima = null; render(); return; }
  const sv = e.target.closest('[data-sv]');
  if (sv) { if (sv.dataset.sv === 'si') await conferma(); else $('argAnt').innerHTML = ''; return; }
  const b = e.target.closest('[data-op]'); if (!b) return;
  const op = b.dataset.op, li = b.closest('li'), i = li ? +li.dataset.ai : -1, x = i >= 0 ? bozza[i] : null;
  const cambia = f => { f(); sporca = true; render(); };
  if (op === 'su' && i > 0) cambia(() => { [bozza[i - 1], bozza[i]] = [bozza[i], bozza[i - 1]]; });
  else if (op === 'giu' && i < bozza.length - 1) cambia(() => { [bozza[i + 1], bozza[i]] = [bozza[i], bozza[i + 1]]; });
  else if (op === 'rin') { const v = prompt('Nuovo titolo', x[0]); if (v && v.trim()) cambia(() => { x[0] = v.trim().slice(0, 200); }); }
  else if (op === 'div') {
    const v = prompt('Dividi in due: scrivi il titolo della seconda parte', x[0] + ' (2)');
    if (v && v.trim()) cambia(() => { bozza.splice(i + 1, 0, [v.trim().slice(0, 200), x[1]]); bozza = A.assicura(K, bozza); });
  }
  else if (op === 'uni' && bozza[i + 1]) {
    const y = bozza[i + 1];
    if (confirm('Unisco «' + x[0] + '» e «' + y[0] + '»? I progressi di entrambi restano sull\'argomento unito.')) cambia(() => { x[0] = x[0] + ' e ' + y[0]; if (y[2] && x[2]) anteprimaAlias[y[2]] = x[2]; bozza.splice(i + 1, 1); });
  }
  else if (op === 'tog') { if (confirm('Tolgo «' + x[0] + '» dall\'elenco?')) cambia(() => { bozza.splice(i, 1); }); }
  else if (op === 'add') { const v = ($('argNuovo').value || '').trim(); if (v) cambia(() => { bozza.push([v.slice(0, 200), '']); bozza = A.assicura(K, bozza); }); }
  else if (op === 'incolla') { const L = leggiElenco($('argIncolla').value); if (!L.length) { $('argMsg').textContent = 'Incolla almeno un argomento, uno per riga.'; return; } anteprima = { titolo: 'Elenco incollato: ' + L.length + ' argomenti', lista: conCodici(L, bozza) }; mostraAnteprima(); }
  else if (op === 'ia') {
    const msg = $('argMsg');
    if (!(window.LAB && window.LAB.askJson)) { msg.textContent = 'Nessuna IA collegata: incolla l\'elenco a mano.'; return; }
    b.disabled = true; msg.textContent = 'Chiedo una proposta…';
    try {
      const ex = NSP.esami[K], r = await window.LAB.askJson(`Proponi l'elenco ordinato degli argomenti da studiare per l'esame universitario «${ex.n}»${NSP.corsoDiLaurea ? ' del corso «' + NSP.corsoDiLaurea + '»' : ''}. Argomenti attuali: ${bozza.map(y => y[0]).join('; ') || 'nessuno'}. Rispondi solo con JSON: {"argomenti":[{"titolo":"...","fonte":"capitolo o lezione, se nota"}]}. Al massimo 40 argomenti; non inventare fonti.`);
      const L = (Array.isArray(r.argomenti) ? r.argomenti : []).map(y => [String(y.titolo || '').trim().slice(0, 200), String(y.fonte || '').trim().slice(0, 200)]).filter(y => y[0]).slice(0, 60);
      if (!L.length) throw { msg: 'La proposta è vuota: riprova o incolla l\'elenco.' };
      anteprima = { titolo: 'Proposta dell\'IA: ' + L.length + ' argomenti (controllala prima di applicarla)', lista: conCodici(L, bozza) }; msg.textContent = ''; mostraAnteprima();
    } catch (er) { msg.textContent = (er && (er.msg || er.message)) || 'L\'IA non ha risposto: riprova o incolla l\'elenco.'; }
    b.disabled = false;
  }
  else if (op === 'salva') salva();
  else if (op === 'annulla') { bozza = null; anteprima = null; render(); }
});

/* ---------- a fine sessione: argomento finito? ---------- */
window.addEventListener('piano-giorno', e => {
  const d = e.detail, box = $('dayInfo'); if (!box) return;
  for (const s of PI.sessDi(d)) {
    const r = (PI.sedDi(d) || {})[s.sid], uid = (r && r.uid) || s.uid || (s.u >= 0 && PI.E[s.id] && PI.E[s.id].u[s.u] ? PI.E[s.id].u[s.u][2] : '');
    if (!r || r.esito !== 'ok' || !uid || PI.st.argFatti[uid] != null) continue;
    const u = PI.E[s.id] && PI.E[s.id].u.find(x => x[2] === uid); if (!u) continue;
    const p = document.createElement('p'); p.className = 'small argq';
    p.innerHTML = `<span>Hai finito «${H(u[0])}»?</span> <button type="button" class="lnk" data-aq="1">Sì</button> <button type="button" class="lnk" data-aq="0">Non ancora</button>`;
    p.onclick = ev => { const b = ev.target.closest('[data-aq]'); if (!b) return; PI.applica(st => { st.argFatti[uid] = b.dataset.aq === '1'; }); };
    box.appendChild(p);
  }
});

window.addEventListener('piano-update', () => { const a = document.activeElement, b = $('argPag'); if (!(b && a && b.contains(a) && /INPUT|TEXTAREA/.test(a.tagName))) render(); });
window.ELENCO = { render, leggiElenco, conCodici, differenze, scegli: k => { if (k !== K) { K = k; bozza = null; anteprima = null; } render(); } };
render();
})();
