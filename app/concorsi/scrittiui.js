/* Scheda «Scritti e orale» del concorso (PLAN-10, punto 9). Logica in web/concorsi/scritti.js.
   - Traccia (scritta o pratica) con il tempo, poi la griglia: i criteri del bando confermati o una griglia generale, detta come tale.
   - Il voto è tuo. Il parere dell'IA solo se lo chiedi, dopo aver detto cosa parte e verso dove; resta a parte e non cambia il voto.
   - Orale: l'orale simulato di sempre (#orale), con il concorso e i suoi argomenti già scelti. */
(() => {
const PI = window.PIANO, S = window.CONC_SCRITTI, CU = window.CONCORSI_UI, BA = window.CONC_BANDO;
if (!PI || !S || !CU) return;
const { H, T, itD } = CU;
const $ = i => document.getElementById(i);
const vista = {};
let tic = null;
const INFO = () => window.NS_INFO || {};
const conIA = () => !!(window.LAB && window.LAB.askJson && INFO().provider && INFO().provider !== 'nessuna');
const servizio = () => INFO().label || INFO().provider || T('il servizio di IA collegato');
const bando = cid => BA ? BA.pulisci(CU.dati(cid).bando) : null;
const prove = cid => S.pulisci(CU.dati(cid).scritti);
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const nuovoId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
const livello = m => T(S.LIVELLI[Math.max(1, Math.min(4, Math.round(m)))]);
const f2 = n => String(Math.round(n * 100) / 100).replace('.', ',');

function scheda(pan, cid) {
  const x = vista[cid] = vista[cid] || { fase: '' };
  let h = '';
  if (x.fase === 'scrivi') h += scrivi(cid, x);
  else if (x.fase === 'griglia') h += griglia(cid, x);
  else h += inizio(cid);
  if (!x.fase) h += storia(cid) + orale(cid);
  pan.innerHTML = h;
  if (x.fase === 'scrivi') avviaTempo(cid);
}
function inizio(cid) {
  const g = S.griglia(bando(cid));
  return `<div class="excard cnscr"><span class="lbl">${H(T('Prova scritta o pratica'))}</span>
    <p class="small">${H(T('Incolla o scrivi una traccia (anche di un concorso passato), dai il tempo e svolgila. Poi ti valuti con la griglia.'))}</p>
    <form data-cnscr="${H(cid)}">
      <div class="row"><label class="small">${H(T('Tipo'))} <select name="tipo"><option value="scritta">${H(T('Prova scritta'))}</option><option value="pratica">${H(T('Prova pratica'))}</option></select></label>
      <label class="small">${H(T('Minuti'))} <input name="min" type="number" min="1" max="600" value="60" inputmode="numeric" style="width:6em"></label></div>
      <label class="small">${H(T('Traccia'))} <textarea name="traccia" rows="4" required maxlength="6000"></textarea></label>
      <p class="small mut">${H(g.dalBando ? T('Griglia: i criteri di valutazione del bando (#).').replace('#', g.voci.length) : T('Il bando non ha criteri di valutazione confermati: userai una griglia generale, non quella della commissione.'))}</p>
      <button class="btn pri" type="submit">${H(T('Comincia'))}</button>
    </form></div>`;
}
function scrivi(cid, x) {
  const p = x.p, resto = p.min * 60 - (Date.now() - x.t0) / 1000;
  return `<div class="excard cnscr"><span class="lbl">${H(T(p.tipo === 'pratica' ? 'Prova pratica' : 'Prova scritta'))}</span>
    <p class="cntraccia">${H(p.traccia)}</p>
    <p class="row"><b role="timer" aria-label="${H(T('Tempo che resta'))}" id="cnScrTimer">${mmss(resto)}</b><span class="small mut" id="cnScrAvviso" aria-live="polite"></span></p>
    <label class="small">${H(T('Svolgimento (puoi anche scrivere su carta)'))} <textarea id="cnScrTesto" rows="12" maxlength="30000">${H(x.bozza || '')}</textarea></label>
    <div class="row"><button class="btn pri" type="button" data-cnscrfine="${H(cid)}">${H(T('Ho finito: alla griglia'))}</button><button class="btn" type="button" data-cnscrannulla="${H(cid)}">${H(T('Lascia stare'))}</button></div></div>`;
}
function griglia(cid, x) {
  const p = x.p;
  return `<div class="excard cnscr"><span class="lbl">${H(T('Come è andata, secondo te'))}</span>
    ${x.finito ? `<p class="small">${H(T('Il tempo è finito.'))}</p>` : ''}
    <p class="small mut">${H(p.dalBando ? T('Criteri del bando confermato.') : T('Griglia generale: il bando non ha criteri di valutazione confermati, quindi non è la griglia della commissione.'))}</p>
    <form data-cnscrvoto="${H(cid)}">
    ${p.voci.map((v, i) => `<fieldset class="cngriglia"><legend>${H(T(v))}</legend>${[1, 2, 3, 4].map(n => `<label class="small"><input type="radio" name="v${i}" value="${n}"> ${H(T(S.LIVELLI[n]))}</label>`).join(' ')}</fieldset>`).join('')}
    <label class="small">${H(T('Note per la prossima volta (facoltative)'))} <textarea name="note" rows="2" maxlength="2000"></textarea></label>
    <button class="btn pri" type="submit">${H(T('Salva la tua valutazione'))}</button></form></div>`;
}
function storia(cid) {
  const L = prove(cid); if (!L.length) return '';
  const deb = S.deboli(L);
  let h = `<h3 class="exh">${H(T('Le tue prove'))}</h3>`;
  if (deb.length) h += `<p class="small">${H(T('Da curare la prossima volta:'))} ${deb.map(d => H(T(d))).join(' · ')}</p>`;
  h += '<ul class="cnscrlist">' + L.slice().reverse().slice(0, 30).map(p => {
    const v = S.voto(p);
    return `<li class="excard"><span class="small mut">${H(itD(p.d))} · ${H(T(p.tipo === 'pratica' ? 'Prova pratica' : 'Prova scritta'))} · ${H(T('# minuti su #').replace('#', Math.round(p.usati / 60)).replace('#', p.min))}</span>
      <p class="small">${H(p.traccia.slice(0, 200))}${p.traccia.length > 200 ? '…' : ''}</p>
      <p><b>${H(T('Il tuo voto'))}:</b> ${v.fatti ? `${f2(v.media)}/4 · ${H(livello(v.media))}` : H(T('non dato'))}${v.fatti < v.di ? ` <span class="small mut">(${H(T('criteri valutati: # su #').replace('#', v.fatti).replace('#', v.di))})</span>` : ''}</p>
      ${p.note ? `<p class="small">${H(p.note)}</p>` : ''}
      ${p.ia ? `<div class="cnia"><span class="lbl">${H(T('Parere dell\'IA'))}</span><p class="small mut">${H(T('È a parte: il tuo voto non cambia.'))}${p.ia.d ? ' · ' + H(itD(p.ia.d)) : ''}</p><p class="small" style="white-space:pre-line">${H(p.ia.testo)}</p></div>` : ''}
      <div class="row">${!p.ia && p.risposta && conIA() ? `<button class="btn" type="button" data-cnscria="${H(cid)}" data-p="${H(p.id)}">${H(T('Chiedi un parere all\'IA'))}</button>` : ''}<button class="linkbtn" type="button" data-cnscrvia="${H(cid)}" data-p="${H(p.id)}">${H(T('Togli'))}</button></div>
      <p class="small msg" data-cnscrmsg="${H(p.id)}" aria-live="polite"></p></li>`;
  }).join('') + '</ul>';
  return h;
}
function orale(cid) {
  const b = bando(cid), prog = b && BA ? BA.valore(b, 'programma') : null, n = ((PI.lavori.di(cid) || {}).u || []).length;
  let h = `<div class="excard cnorale"><span class="lbl">${H(T('Orale'))}</span>`;
  if (Array.isArray(prog) && prog.length) h += `<p class="small">${H(T('Materie del bando:'))} ${prog.map(H).join(' · ')}</p>`;
  else h += `<p class="small mut">${H(T('Il programma del bando non è ancora confermato.'))}</p>`;
  if (n) h += `<p class="small">${H(T('L\'orale simulato usa gli argomenti di questo concorso (#): ne sceglie uno e ti fa una domanda come la commissione.').replace('#', n))}</p><a class="btn pri" href="#orale" data-cnorale="${H(cid)}">${H(T('Prova l\'orale simulato'))}</a>`;
  else h += `<p class="small">${H(T('Per l\'orale simulato servono gli argomenti del concorso: portali dal programma nella scheda Argomenti.'))} <a href="${H(window.LAVORI.href(cid, 'argomenti'))}">${H(T('Vai agli argomenti'))}</a></p>`;
  return h + '</div>';
}
function avviaTempo(cid) {
  clearInterval(tic);
  tic = setInterval(() => {
    const x = vista[cid], el = $('cnScrTimer');
    if (!x || x.fase !== 'scrivi' || !el) { clearInterval(tic); return; }
    const resto = x.p.min * 60 - (Date.now() - x.t0) / 1000;
    el.textContent = mmss(resto);
    const a = $('cnScrAvviso');
    if (a && resto <= 300 && !x.avvisato) { x.avvisato = true; a.textContent = T('Mancano 5 minuti.'); }
    if (resto <= 0) fine(cid, true);
  }, 1000);
}
function fine(cid, finito) {
  const x = vista[cid]; if (!x || x.fase !== 'scrivi') return;
  clearInterval(tic);
  const t = $('cnScrTesto'); x.p.risposta = t ? t.value : (x.bozza || '');
  x.p.usati = Math.min(x.p.min * 60, Math.round((Date.now() - x.t0) / 1000));
  x.fase = 'griglia'; x.finito = !!finito;
  ridisegna();
  const f = document.querySelector('[data-cnscrvoto] input'); if (f) f.focus();
}
document.addEventListener('input', e => { if (e.target && e.target.id === 'cnScrTesto') { for (const x of Object.values(vista)) if (x.fase === 'scrivi') x.bozza = e.target.value; } });
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-cnscr]');
  if (f) {
    e.preventDefault(); const cid = f.dataset.cnscr, tr = f.elements.traccia.value.trim(); if (!tr) return;
    const g = S.griglia(bando(cid));
    vista[cid] = { fase: 'scrivi', t0: Date.now(), bozza: '', p: { id: nuovoId(), tipo: f.elements.tipo.value, traccia: tr.slice(0, 6000), min: Math.max(1, Math.min(600, +f.elements.min.value || 60)), voci: g.voci, dalBando: g.dalBando } };
    ridisegna(); const t = $('cnScrTesto'); if (t) t.focus(); return;
  }
  const v = e.target.closest && e.target.closest('[data-cnscrvoto]');
  if (v) {
    e.preventDefault(); const cid = v.dataset.cnscrvoto, x = vista[cid]; if (!x || !x.p) return;
    const p = Object.assign({}, x.p, { d: PI.today(), voti: x.p.voci.map((_, i) => { const r = v.querySelector(`input[name="v${i}"]:checked`); return r ? +r.value : 0; }), note: v.elements.note.value });
    CU.cambia(cid, d => { d.scritti = S.pulisci((d.scritti || []).concat([p])); });
    vista[cid] = { fase: '' }; ridisegna();
  }
});
document.addEventListener('click', async e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnscrfine]'))) { fine(el.dataset.cnscrfine, false); return; }
  if ((el = q('[data-cnscrannulla]'))) { if (!confirm(T('Lasciare stare questa prova? Lo svolgimento non si salva.'))) return; clearInterval(tic); vista[el.dataset.cnscrannulla] = { fase: '' }; ridisegna(); return; }
  if ((el = q('[data-cnscrvia]'))) { if (!confirm(T('Togliere questa prova?'))) return; const id = el.dataset.p; CU.cambia(el.dataset.cnscrvia, d => { d.scritti = (d.scritti || []).filter(p => p.id !== id); }); ridisegna(); return; }
  if ((el = q('[data-cnorale]'))) {
    const cid = el.dataset.cnorale;
    setTimeout(() => { const s = $('orEx'); if (s && [...s.options].some(o => o.value === cid)) { s.value = cid; s.dispatchEvent(new Event('change', { bubbles: true })); } }, 0);
    return;
  }
  if ((el = q('[data-cnscria]'))) {
    const cid = el.dataset.cnscria, p = prove(cid).find(x => x.id === el.dataset.p), m = document.querySelector(`[data-cnscrmsg="${el.dataset.p}"]`);
    if (!p || !conIA()) return;
    // prima di inviare: che cosa parte e verso dove
    if (!confirm(T('Partono la traccia, il tuo svolgimento e i criteri verso #. Il tuo voto, i dati personali, le ricevute e i titoli non partono. Continuare?').replace('#', servizio()))) return;
    el.disabled = true; if (m) m.textContent = T('L\'IA sta leggendo…');
    try {
      const testo = S.daIA(await window.LAB.askJson(S.promptIA(p)));
      if (!testo) throw new Error('vuoto');
      CU.cambia(cid, d => { d.scritti = S.pulisci((d.scritti || []).map(x => x.id === p.id ? Object.assign({}, x, { ia: { testo, d: PI.today(), servizio: servizio() } }) : x)); });
      ridisegna();
    } catch (er) { if (m) m.textContent = T('L\'IA non ha risposto: la tua valutazione resta com\'è.'); el.disabled = false; }
  }
});
CU.registra('scritti', scheda);
window.CONCORSI_SCRITTI_UI = { vista };
})();
