/* Impegni nel calendario (sotto la griglia del mese): aggiungi, sposta, togli, con effetto sullo studio.
   - Viste: Mese (la griglia, con ◆ sui giorni con impegni), Settimana, Agenda (i prossimi 40 impegni).
   - Spostare: trascina un impegno dell'agenda su un giorno del calendario, oppure (da tastiera) «Sposta» con il campo data.
     Ogni spostamento e ogni «Togli» si possono annullare.
   - Effetto: Non studio, Studio meno (minuti), Non cambia niente; se cambia il piano si vede prima l'anteprima.
   - .ics: esporta gli impegni; importa senza doppioni (gli importati non cambiano il piano finché non scegli l'effetto).
   I titoli passano sempre da H(). La logica sta in web/eventi.js. */
(() => {
const PI = window.PIANO, EV = window.EVENTI, OR = window.ORGANIZZA;
if (!PI || !EV) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let vista = 'agenda', modifica = null, annulla = null;

const opz = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${H(Array.isArray(v) ? v[0] : v)}</option>`).join('');
function form(e) {
  e = e || { titolo: '', tipo: 'lezione', d: PI.today(), rip: 'no', effetto: 'niente', meno: 60 };
  return `<div class="evform"><div class="row">
      <label class="small">Titolo <input data-ef="titolo" value="${H(e.titolo)}" maxlength="120"></label>
      <label class="small">Tipo <select data-ef="tipo">${opz(EV.TIPI, e.tipo)}</select></label>
      <label class="small">Giorno <input type="date" data-ef="d" value="${H(e.d)}"></label>
      <label class="small">Fino al (più giorni) <input type="date" data-ef="fine" value="${H(e.fine || '')}"></label>
      <label class="small">Ora <input type="time" data-ef="ora" value="${H(e.ora || '')}"></label></div>
    <div class="row"><label class="small">Si ripete <select data-ef="rip"><option value="no"${e.rip === 'no' ? ' selected' : ''}>No</option><option value="settimana"${e.rip === 'settimana' ? ' selected' : ''}>Ogni settimana</option><option value="mese"${e.rip === 'mese' ? ' selected' : ''}>Ogni mese</option></select></label>
      <label class="small">fino al <input type="date" data-ef="fino" value="${H(e.fino || '')}"></label></div>
    <fieldset class="small"><legend>E lo studio?</legend>${Object.entries(EV.EFFETTI).map(([k, [n, d]]) => `<label class="blk"><input type="radio" name="evEff" value="${k}"${e.effetto === k ? ' checked' : ''}> <b>${H(n)}</b>: <span class="mut">${H(d)}</span></label>`).join('')}
      <label class="blk">Minuti in meno <input type="number" data-ef="meno" min="10" max="600" step="5" value="${H(e.meno || 60)}" style="width:80px"></label></fieldset>
    <div class="row"><button type="button" class="btn pri" data-ev="salva">${modifica ? 'Salva l\'impegno' : 'Aggiungi l\'impegno'}</button>${modifica ? '<button type="button" class="btn" data-ev="chiudi">Annulla</button>' : ''}</div></div>`;
}
const leggi = box => {
  const o = {}; box.querySelectorAll('[data-ef]').forEach(i => { o[i.dataset.ef] = i.value; });
  o.effetto = (box.querySelector('input[name="evEff"]:checked') || { value: 'niente' }).value; return o;
};
function riga(x) {
  const e = x.e;
  return `<li draggable="true" data-eu="${H(e.uid)}" data-ed="${H(x.d)}"><span><b>${H(e.titolo)}</b> <span class="small mut">${H(PI.shortD(x.d))}${e.ora ? ' ' + H(e.ora) : ''} · ${H(EV.TIPI[e.tipo])} · ${H(EV.EFFETTI[e.effetto][0])}${e.effetto === 'meno' ? ' (' + e.meno + ' min)' : ''}${e.rip !== 'no' ? ' · si ripete' : ''}</span></span>
    <span class="row">${e.tipo === 'scadenza' ? `<button type="button" class="lnk" data-ev="fatta" aria-pressed="${!!e.fatto}">${e.fatto ? '✓ Fatta' : 'Segna fatta'}</button>` : ''}<button type="button" class="lnk" data-ev="mod">Modifica</button><label class="small">Sposta a <input type="date" data-ev-sposta="1" value="${H(x.d)}" aria-label="Sposta ${H(e.titolo)} a un altro giorno"></label><button type="button" class="lnk" data-ev="tog">Togli</button></span></li>`;
}
function render() {
  const box = $('evCfg'); if (!box) return;
  const t = PI.today(), L = PI.st.eventi;
  let corpo = '';
  // agenda: i prossimi 40 impegni da oggi (fino a due anni)
  if (vista === 'agenda') { const A = EV.agenda(L, t, PI.add(t, 730)).slice(0, 40); corpo = A.length ? `<ul class="evl">${A.map(riga).join('')}</ul>` : '<p class="small mut">Nessun impegno in programma.</p>'; }
  else if (vista === 'settimana') {
    const lun = PI.add(t, -((new Date(t + 'T12:00').getDay() + 6) % 7));
    corpo = `<div class="evsett">${[0, 1, 2, 3, 4, 5, 6].map(k => { const d = PI.add(lun, k), S = PI.sessDi(d), A = EV.agenda(L, d, d);
      return `<div class="small"><b>${H(PI.long(d))}</b> · ${S.length ? H(PI.riassuntoSess(S)) : '<span class="mut">niente studio</span>'}${A.length ? `<ul class="evl">${A.map(riga).join('')}</ul>` : ''}</div>`; }).join('')}</div>`;
  } else corpo = '<p class="small mut">Nel mese i giorni con impegni hanno il segno ◆. Trascina un impegno dall\'agenda su un giorno per spostarlo.</p>';
  box.innerHTML = `<h3>Impegni</h3>
    <div class="row" role="group" aria-label="Vista">${[['mese', 'Mese'], ['settimana', 'Settimana'], ['agenda', 'Agenda']].map(([k, n]) => `<button type="button" class="btn${vista === k ? ' pri' : ''}" data-vista="${k}" aria-pressed="${vista === k}">${n}</button>`).join('')}</div>
    ${corpo}
    <p class="msg small" id="evMsg" aria-live="polite">${annulla ? `<span>${H(annulla.testo)}</span> <button type="button" class="lnk" data-ev="annulla">Annulla</button>` : ''}</p>
    <details${modifica ? ' open' : ''}><summary class="small">${modifica ? 'Modifica l\'impegno' : 'Aggiungi un impegno'}</summary>${form(modifica)}</details>
    <div id="evAnt"></div>
    <div class="row"><button type="button" class="btn" data-ev="esporta">Esporta (.ics)</button><label class="btn">Importa (.ics) <input type="file" accept=".ics,text/calendar" data-ev-imp="1" hidden></label></div>`;
}
// cambia gli impegni: se cambia il piano, prima l'anteprima
// «extra»: un cambio in più nello stesso passo (per le scadenze tolte: la data, perché il telefono non le rimetta)
function cambia(f, testo, und, extra) {
  const prova = st => { st.eventi = EV.pulisci(f(JSON.parse(JSON.stringify(st.eventi)))); if (extra) extra(st); };
  let r = null; try { r = PI.anteprima(prova); } catch (e) { r = null; }
  const tocca = r && JSON.stringify(r.prima.sess) !== JSON.stringify(r.dopo.sess);
  const fai = () => { PI.applica(prova); annulla = und ? { testo, f: und } : null; modifica = null; render(); };
  if (tocca && OR && OR.anteprima) OR.anteprima($('evAnt'), testo, prova, () => { annulla = und ? { testo, f: und } : null; modifica = null; render(); });
  else fai();
}
document.addEventListener('click', e => {
  const box = $('evCfg'); if (!box || !box.contains(e.target)) return;
  const v = e.target.closest('[data-vista]'); if (v) { vista = v.dataset.vista; render(); return; }
  const b = e.target.closest('[data-ev]'); if (!b) return;
  const li = b.closest('[data-eu]'), uid = li && li.dataset.eu, ev = uid && PI.st.eventi.find(x => x.uid === uid);
  const prima = JSON.parse(JSON.stringify(PI.st.eventi));
  const k = b.dataset.ev;
  if (k === 'salva') {
    const o = leggi(box), msg = $('evMsg');
    if (!o.titolo.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(o.d)) { msg.textContent = 'Scrivi un titolo e scegli il giorno.'; return; }
    const id = modifica && modifica.uid;
    // modificando una scadenza restano «fatta», il progetto e la categoria
    cambia(L => id ? L.map(x => x.uid === id ? Object.assign({ uid: id, fatto: x.fatto, lav: x.lav, cat: x.cat, fonte: x.fonte, mod: Date.now() }, o) : x) : [...L, Object.assign({ uid: EV.nuovoUid(), mod: Date.now() }, o)], (id ? 'Impegno modificato: ' : 'Impegno aggiunto: ') + o.titolo.trim(), () => prima);
  }
  else if (k === 'chiudi') { modifica = null; render(); }
  else if (k === 'mod' && ev) { modifica = ev; render(); }
  else if (k === 'fatta' && ev) cambia(L => L.map(x => x.uid === uid ? Object.assign({}, x, { fatto: !x.fatto, mod: Date.now() }) : x), (ev.fatto ? 'Da fare: ' : 'Fatta: ') + ev.titolo, () => prima);
  else if (k === 'tog' && ev) cambia(L => L.filter(x => x.uid !== uid), 'Impegno tolto: ' + ev.titolo, () => prima, ev.tipo === 'scadenza' ? st => { st.tolti = Object.assign({}, st.tolti, { [uid]: Date.now() }); } : null);
  // annullare rimette le scadenze con una data più nuova di quella in cui erano state tolte
  else if (k === 'annulla' && annulla) { const und = annulla.f(), ora = Date.now(); annulla = null; PI.applica(st => { st.eventi = EV.pulisci(und.map(x => x.tipo === 'scadenza' && st.tolti && st.tolti[x.uid] ? Object.assign({}, x, { mod: ora }) : x)); }); render(); }
  else if (k === 'esporta') {
    const blob = new Blob([EV.ics(PI.st.eventi)], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'impegni.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
});
// sposta un impegno (o la serie, se si ripete) di tanti giorni quanti tra la vecchia e la nuova data
function sposta(uid, da, a) {
  const ev = PI.st.eventi.find(x => x.uid === uid); if (!ev || !/^\d{4}-\d{2}-\d{2}$/.test(a) || a === da) return;
  const n = Math.round((Date.parse(a + 'T12:00') - Date.parse(da + 'T12:00')) / 864e5), prima = JSON.parse(JSON.stringify(PI.st.eventi));
  cambia(L => L.map(x => x.uid !== uid ? x : Object.assign({}, x, { d: PI.add(x.d, n) }, x.fine ? { fine: PI.add(x.fine, n) } : {}, x.fino ? { fino: PI.add(x.fino, n) } : {})), 'Impegno spostato: ' + ev.titolo, () => prima);
}
document.addEventListener('change', e => {
  const box = $('evCfg'), t = e.target; if (!box || !box.contains(t)) return;
  if (t.dataset.evSposta) { const li = t.closest('[data-eu]'); sposta(li.dataset.eu, li.dataset.ed, t.value); }
  if (t.dataset.evImp && t.files && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      const x = EV.leggiIcs(String(r.result || ''), PI.st.eventi), ant = $('evAnt');
      ant.innerHTML = `<div class="ant"><p class="small"><span>Nel file: ${x.nuovi.length} impegni nuovi, ${x.doppi.length} già presenti (non li aggiungo due volte).</span> <span class="mut">Gli impegni importati non cambiano il piano finché non scegli tu l'effetto.</span></p>
        <div class="row"><button type="button" class="btn" data-ap="si"${x.nuovi.length ? '' : ' disabled'}>Applica</button><button type="button" class="btn" data-ap="no">Annulla</button></div></div>`;
      ant.onclick = ev => { const b = ev.target.closest('[data-ap]'); if (!b) return; ant.onclick = null; ant.innerHTML = ''; if (b.dataset.ap === 'si') { const prima = JSON.parse(JSON.stringify(PI.st.eventi)); PI.applica(st => { st.eventi = EV.pulisci([...st.eventi, ...x.nuovi]); }); annulla = { testo: 'Importati ' + x.nuovi.length + ' impegni', f: () => prima }; render(); } };
    };
    r.readAsText(t.files[0]);
  }
});
// trascina dall'agenda a un giorno del calendario
document.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('#evCfg [data-eu]'); if (li && e.dataTransfer) e.dataTransfer.setData('text/plain', li.dataset.eu + '|' + li.dataset.ed); });
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('#grid .cell[data-d]')) e.preventDefault(); });
document.addEventListener('drop', e => {
  const c = e.target.closest && e.target.closest('#grid .cell[data-d]'), v = e.dataTransfer && e.dataTransfer.getData('text/plain'); if (!c || !v || !v.includes('|')) return;
  e.preventDefault(); const [uid, da] = v.split('|'); sposta(uid, da, c.dataset.d);
});
// nel dettaglio del giorno: gli impegni di quel giorno
window.addEventListener('piano-giorno', e => {
  const d = e.detail, box = $('dayInfo'); if (!box) return;
  const A = EV.agenda(PI.st.eventi, d, d); if (!A.length) return;
  const p = document.createElement('div'); p.className = 'small evgiorno';
  p.innerHTML = `<b>Impegni</b><ul class="evl">${A.map(x => `<li>◆ <span>${H(x.e.titolo)}</span>${x.e.ora ? ' ' + H(x.e.ora) : ''} · <span>${H(EV.EFFETTI[x.e.effetto][0])}</span></li>`).join('')}</ul>`;
  box.appendChild(p);
});
window.addEventListener('piano-update', () => { const a = document.activeElement, b = $('evCfg'); if (!(b && a && b.contains(a) && /INPUT|SELECT/.test(a.tagName))) render(); });
window.IMPEGNI = { render, sposta };
render();
})();
