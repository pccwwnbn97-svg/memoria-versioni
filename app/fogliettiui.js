/* «I foglietti» nell'app (PLAN-11, punto 4), con la logica di web/foglietti.js. In Studia (#foglietti, per qualsiasi testo)
   e nella scheda «Foglietti» di tesi e progetti (il tavolo è quello del lavoro).
   Con il mouse si trascinano; con il dito e con la tastiera ogni foglietto ha il menu «Mucchio» e i pulsanti su e giù.
   Le note del lettore e le voci delle Fonti diventano foglietti tenendo la pagina. I mucchi diventano capitoli della tesi
   solo dopo l'anteprima. Insieme: ognuno manda i suoi foglietti in un file; quelli degli altri hanno un colore per persona,
   che si può nascondere. */
(() => {
const PI = window.PIANO, FG = window.FOGLIETTI;
if (!PI || !FG) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = s => window.I18N ? window.I18N.t(s) : s;
const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const F = () => { const s = PI.st; if (!s.fogli || !s.fogli.f) s.fogli = FG.pulisci(s.fogli); return s.fogli; };
const COL = ['#7a5af8', '#0e9384', '#dd2590', '#b54708', '#2e90fa', '#4e5ba6'];
const colore = chi => { let h = 0; for (const c of String(chi)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COL[h % COL.length]; };
const SOPR = 'memoria.lezione.soprannome';
let stato = { tav: '', nascosti: [], dom: '', ante: null, doppi: null, host: null };
const salva = () => { PI.save(); disegna(); };
const msg = t => { const m = stato.host && stato.host.querySelector('[data-fgmsg]'); if (m) m.textContent = t; };
const lavoroDi = tav => PI.lavori && PI.lavori.di ? PI.lavori.di(tav) : null;

function assicura(tav, nome, lav) { const f = F(); if (!f.t[tav] || f.t[tav].via) f.t[tav] = { nome: nome || T('Foglietti'), lav: lav || '', ts: Date.now() }; return tav; }
function foglio([id, v], mucchiL) {
  const altri = v.chi ? ` style="border-left-color:${colore(v.chi)}"` : '';
  return `<li class="fgf${v.chi ? ' fgaltri' : ''}" draggable="true" data-fgid="${H(id)}"${altri}>
    <span class="fgt">${H(v.t)}</span>${v.src ? `<span class="small mut">${v.src.nome ? H(v.src.nome) + (v.src.pag ? ', p. ' + v.src.pag : '') : H(v.src.fonte)}</span>` : ''}${v.chi ? `<span class="small" style="color:${colore(v.chi)}">${H(v.chi)}</span>` : ''}
    <span class="row fgazioni"><label class="small">${T('Mucchio')} <select data-fgsposta="${H(id)}"><option value="">${T('Sparsi')}</option>${mucchiL.map(m => `<option value="${H(m.id)}" ${m.id === v.m ? 'selected' : ''}>${H(m.nome || T('Senza nome'))}</option>`).join('')}</select></label>
      <button type="button" class="btn sm" data-fgsu="${H(id)}" aria-label="${T('Su')}">↑</button><button type="button" class="btn sm" data-fggiu="${H(id)}" aria-label="${T('Giù')}">↓</button>
      <button type="button" class="btn sm" data-fgdom="${H(id)}" aria-expanded="${stato.dom === id}">${T('Domande sul testo')}</button><button type="button" class="btn sm" data-fgvia="${H(id)}">${T('Taglia')}</button></span>
    ${stato.dom === id ? domande(v.t) : ''}</li>`;
}
function domande(t) {
  const D = FG.domande(t, PI.st.parole || {}, window.CONTROLLO_TESI, window.PAROLE && window.PAROLE.inTesto);
  return `<ul class="small fgdom">${D.map(d => `<li>${H(T(d.q))}${d.parole ? ' <span class="mut">(' + d.parole.map(H).join(', ') + ')</span>' : ''}</li>`).join('')}</ul>`;
}
function disegna() {
  const host = stato.host; if (!host) return; const tav = stato.tav, f = F();
  const fuori = !stato.fisso;
  const tavoli = FG.vivi(f.t).filter(([, v]) => !v.lav);
  if (!tav || !f.t[tav] || f.t[tav].via) {
    host.innerHTML = `<div class="row">${fuori ? tavoliSel(tavoli) : ''}<button type="button" class="btn pri" data-fgtnuovo="1">${T('Nuovo tavolo di foglietti')}</button></div><p class="small mut">${T('Un\'idea per foglietto, senza ordine. Poi si fanno i mucchi.')}</p><p class="small" data-fgmsg="1" role="status"></p>`;
    return;
  }
  const M = FG.mucchi(f, tav, stato.nascosti), mL = M.mucchi, pers = FG.persone(f, tav), lav = lavoroDi(f.t[tav].lav || tav);
  host.innerHTML = `${fuori ? `<div class="row">${tavoliSel(tavoli)}<button type="button" class="btn sm" data-fgtnuovo="1">${T('Nuovo tavolo di foglietti')}</button></div>` : ''}
    <form class="row" data-fgadd="1"><textarea name="t" rows="2" placeholder="${T('Un\'idea, una frase, un dubbio')}" aria-label="${T('Nuovo foglietto')}"></textarea><button class="btn pri">${T('Aggiungi il foglietto')}</button></form>
    <div class="row"><button type="button" class="btn sm" data-fgnote="1">${T('Dalle note del lettore')}</button>${lav && lav.tipo === 'tesi' ? `<button type="button" class="btn sm" data-fgfonti="1">${T('Dalle Fonti')}</button>` : ''}
      <button type="button" class="btn sm" data-fgmnuovo="1">${T('Nuovo mucchio')}</button><button type="button" class="btn sm" data-fgdoppi="1">${T('Cerca i doppioni')}</button>
      ${lav && lav.tipo === 'tesi' ? `<button type="button" class="btn sm" data-fgcap="1">${T('I mucchi come capitoli della tesi')}</button>` : ''}</div>
    <p class="small" data-fgmsg="1" role="status"></p>
    ${stato.doppi ? `<div class="anteprima"><p class="small"><b>${T('Doppioni')}</b></p>${stato.doppi.length ? stato.doppi.map((g, i) => `<p class="small">${g.map(id => '«' + H((f.f[id] || {}).t || '') + '»').join(' = ')} <button type="button" class="btn sm" data-fgdoppiok="${i}">${T('Tieni il primo, togli gli altri')}</button></p>`).join('') : `<p class="small mut">${T('Nessun doppione.')}</p>`}<button type="button" class="btn sm" data-fgdoppino="1">${T('Chiudi')}</button></div>` : ''}
    ${stato.ante ? `<div class="anteprima"><p class="small"><b>${T('Anteprima dei capitoli')}</b></p><ol class="small">${stato.ante.capitoli.map(c => `<li class="${stato.ante.nuovi.includes(c.t) ? 'cambia' : ''}">${H(c.t)}${stato.ante.nuovi.includes(c.t) ? ' <span class="chip small">' + T('nuovo') + '</span>' : ''}</li>`).join('')}</ol>
      <div class="row"><button type="button" class="btn pri" data-fgcapok="1">${T('Applica')}</button><button type="button" class="btn" data-fgcapno="1">${T('Annulla')}</button></div></div>` : ''}
    ${pers.length ? `<p class="small">${T('Foglietti di altre persone')}: ${pers.map(p => `<label class="chk"><input type="checkbox" data-fgpers="${H(p)}" ${stato.nascosti.includes(p) ? '' : 'checked'}> <span style="color:${colore(p)}">■</span> ${H(p)}</label>`).join(' ')}</p>` : ''}
    <div class="fgtav">
      <section class="fgm" data-fgdrop=""><h4>${T('Sparsi')} <span class="small mut">(${M.sparsi.length})</span></h4><ul class="fgl">${M.sparsi.map(x => foglio(x, mL)).join('')}</ul></section>
      ${mL.map(m => `<section class="fgm" data-fgdrop="${H(m.id)}"><div class="row"><input value="${H(m.nome)}" data-fgmnome="${H(m.id)}" aria-label="${T('Nome del mucchio')}" placeholder="${T('Nome del mucchio')}"><button type="button" class="btn sm" data-fgmsu="${H(m.id)}" aria-label="${T('Sposta il mucchio prima')}">←</button><button type="button" class="btn sm" data-fgmgiu="${H(m.id)}" aria-label="${T('Sposta il mucchio dopo')}">→</button><button type="button" class="x" data-fgmvia="${H(m.id)}" aria-label="${T('Togli il mucchio')}">✕</button></div>
        <ul class="fgl">${m.voci.map(x => foglio(x, mL)).join('')}</ul></section>`).join('')}
    </div>
    <details class="fginsieme"><summary>${T('Insieme ad altre persone')}</summary>
      <p class="small">${T('Ognuno prepara i suoi foglietti e li manda in un file; qui si uniscono in un mucchio solo, con un colore per persona.')}${lav && lav.tipo === 'tesi' ? ' <b>' + T('Per una tesi valgono le regole del tuo corso sul lavoro di gruppo.') + '</b>' : ''}</p>
      <div class="row"><label class="small">${T('Il tuo nome nel file (facoltativo)')} <input data-fgchi="1" maxlength="40" value="${H((() => { try { return localStorage.getItem(SOPR) || ''; } catch (e) { return ''; } })())}"></label>
        <button type="button" class="btn sm" data-fgesporta="1">${T('Scarica i miei foglietti')}</button>
        <label class="btn sm">${T('Aggiungi i foglietti di un\'altra persona')}<input type="file" accept=".json,application/json" data-fgfile="1" hidden></label></div></details>`;
}
const tavoliSel = L => L.length ? `<label class="small">${T('Tavolo')} <select data-fgtav="1">${L.map(([id, v]) => `<option value="${H(id)}" ${id === stato.tav ? 'selected' : ''}>${H(v.nome)}</option>`).join('')}</select></label>` : '';

function monta(host, tav, fisso) {
  stato.host = host; stato.fisso = !!fisso;
  if (tav) stato.tav = tav; else if (!stato.tav || !F().t[stato.tav] || F().t[stato.tav].lav) stato.tav = (FG.vivi(F().t).find(([, v]) => !v.lav) || [''])[0];
  if (!host.dataset.fgon) { host.dataset.fgon = '1'; host.addEventListener('click', clic); host.addEventListener('change', cambio); host.addEventListener('submit', invio); host.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('[data-fgid]'); if (li && e.dataTransfer) { e.dataTransfer.setData('text/plain', li.dataset.fgid); e.dataTransfer.effectAllowed = 'move'; } });
    host.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('[data-fgdrop]')) e.preventDefault(); });
    host.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('[data-fgdrop]'); if (!z || !e.dataTransfer) return; e.preventDefault(); const id = e.dataTransfer.getData('text/plain'), su0 = e.target.closest('[data-fgid]'); if (F().f[id]) { FG.sposta(F(), id, z.dataset.fgdrop, su0 && su0.dataset.fgid !== id ? su0.dataset.fgid : null); salva(); } }); }
  disegna();
}
function invio(e) {
  const fm = e.target.closest('[data-fgadd]'); if (!fm) return; e.preventDefault();
  const ta0 = fm.querySelector('textarea'), t = ta0.value.trim(); if (!t) return; const n = FG.vivi(F().f, stato.tav).length;
  F().f[nid('f')] = { tav: stato.tav, t: t.slice(0, 2000), m: '', ord: n, chi: '', ts: Date.now() }; salva();
  const ta = stato.host.querySelector('[data-fgadd] textarea'); if (ta) ta.focus();
}
async function cambio(e) {
  const t = e.target, d = t.dataset;
  if (d.fgtav) { stato.tav = t.value; stato.ante = null; stato.doppi = null; disegna(); return; }
  if (d.fgsposta) { FG.sposta(F(), d.fgsposta, t.value, null); salva(); const s = stato.host.querySelector(`[data-fgsposta="${d.fgsposta}"]`); if (s) s.focus(); return; }
  if (d.fgmnome) { const m = F().m[d.fgmnome]; if (m) { F().m[d.fgmnome] = Object.assign({}, m, { nome: t.value.trim().slice(0, 120), ts: Date.now() }); PI.save(); } return; }
  if (d.fgpers) { const p = d.fgpers; stato.nascosti = t.checked ? stato.nascosti.filter(x => x !== p) : stato.nascosti.concat(p); disegna(); return; }
  if (d.fgfile) {
    const f = t.files && t.files[0]; t.value = ''; if (!f) return;
    const r = FG.leggi(await f.text()); if (!r.ok) { msg(T(r.errore)); return; }
    if (!confirm(T('Aggiungo i foglietti di') + ' ' + r.file.chi + ' (' + r.file.foglietti.length + ')? ' + T('Restano segnati con il suo nome e si possono nascondere.'))) return;
    const x = FG.importa(F(), stato.tav, r.file); PI.save(); disegna(); msg(T('Foglietti aggiunti') + ': ' + x.n + '.');
  }
}
function clic(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, f = F();
  if (d.fgtnuovo) { const nome = prompt(T('Nome del tavolo (per esempio il titolo del testo)'), ''); if (nome == null) return; const id = nid('t'); f.t[id] = { nome: nome.trim() || T('Foglietti'), lav: '', ts: Date.now() }; stato.tav = id; salva(); return; }
  if (d.fgmnuovo) { const n = FG.vivi(f.m, stato.tav).length, id = nid('m'); f.m[id] = { tav: stato.tav, nome: '', ord: n, ts: Date.now() }; salva(); const i = stato.host.querySelector(`[data-fgmnome="${id}"]`); if (i) i.focus(); return; }
  if (d.fgmvia) { for (const [k, v] of FG.vivi(f.f, stato.tav)) if (v.m === d.fgmvia) f.f[k] = Object.assign({}, v, { m: '', ts: Date.now() }); FG.togli(f, 'm', d.fgmvia); salva(); return; }
  if (d.fgmsu || d.fgmgiu) { FG.suMucchio(f, d.fgmsu || d.fgmgiu, d.fgmsu ? -1 : 1); salva(); return; }
  if (d.fgsu || d.fggiu) { const id = d.fgsu || d.fggiu; FG.su(f, id, d.fgsu ? -1 : 1); salva(); const x = stato.host.querySelector(`[data-${d.fgsu ? 'fgsu' : 'fggiu'}="${id}"]`); if (x) x.focus(); return; }
  if (d.fgvia) { FG.togli(f, 'f', d.fgvia); salva(); msg(T('Foglietto tagliato.')); return; }
  if (d.fgdom) { stato.dom = stato.dom === d.fgdom ? '' : d.fgdom; disegna(); return; }
  if (d.fgdoppi) { stato.doppi = FG.doppioni(f, stato.tav); disegna(); return; }
  if (d.fgdoppino) { stato.doppi = null; disegna(); return; }
  if (d.fgdoppiok != null) { const g = (stato.doppi || [])[+d.fgdoppiok] || []; g.slice(1).forEach(id => FG.togli(f, 'f', id)); stato.doppi = FG.doppioni(f, stato.tav); salva(); return; }
  if (d.fgnote) {
    // le note e le evidenziazioni del lettore (dell'esame o del lavoro) diventano foglietti, con il file e la pagina
    const gia = new Set(FG.vivi(f.f, stato.tav).map(([, v]) => v.t)); let n = FG.vivi(f.f, stato.tav).length, k = 0;
    for (const x of Object.values(((PI.st.lettura || {}).note) || {})) { const t = (x.testo || (x.a && x.a.exact) || '').trim(); if (!t || gia.has(t)) continue; f.f[nid('f')] = { tav: stato.tav, t: t.slice(0, 2000), m: '', ord: n++, chi: '', src: { nome: x.nome || '', pag: x.pag || 0 }, ts: Date.now() }; gia.add(t); k++; }
    salva(); msg(k ? T('Foglietti dalle note') + ': ' + k + '.' : T('Nessuna nota nuova nel lettore.')); return;
  }
  if (d.fgfonti) {
    const lid = f.t[stato.tav].lav || stato.tav, D = PI.lavori.dati(lid), gia = new Set(FG.vivi(f.f, stato.tav).map(([, v]) => v.t)); let n = FG.vivi(f.f, stato.tav).length, k = 0;
    for (const x of Object.values(D.fonti || {})) { const t = [x.autori, x.anno && '(' + x.anno + ')', x.titolo].filter(Boolean).join(' ') + (x.nota ? ' — ' + x.nota : ''); if (!t.trim() || gia.has(t)) continue; f.f[nid('f')] = { tav: stato.tav, t: t.slice(0, 2000), m: '', ord: n++, chi: '', src: { fonte: [x.autori, x.anno].filter(Boolean).join(', '), pag: 0 }, ts: Date.now() }; k++; }
    salva(); msg(k ? T('Foglietti dalle Fonti') + ': ' + k + '.' : T('Nessuna fonte nuova.')); return;
  }
  if (d.fgcap) { const lid = f.t[stato.tav].lav || stato.tav, D = PI.lavori.dati(lid); stato.ante = FG.capitoli(f, stato.tav, D.capitoli || [], window.TESI && window.TESI.nuovoK); if (!stato.ante.nuovi.length && !(FG.mucchi(f, stato.tav).mucchi.length)) msg(T('Fai prima qualche mucchio con un nome.')); disegna(); return; }
  if (d.fgcapno) { stato.ante = null; disegna(); msg(T('Niente è cambiato nella tesi.')); return; }
  if (d.fgcapok && stato.ante) { const lid = f.t[stato.tav].lav || stato.tav, D = PI.lavori.dati(lid); D.capitoli = stato.ante.capitoli; PI.lavori.salvaDati(lid, D); stato.ante = null; disegna(); msg(T('Capitoli aggiornati: li trovi nella scheda Capitoli.')); return; }
  if (d.fgesporta) {
    const chi = (stato.host.querySelector('[data-fgchi]') || {}).value || ''; try { localStorage.setItem(SOPR, chi); } catch (x) {}
    const o = FG.esporta(f, stato.tav, chi), bl = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(bl), a = document.createElement('a');
    a.href = u; a.download = 'foglietti-' + String(f.t[stato.tav].nome).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '.json'; document.body.appendChild(a); a.click(); a.remove();
    msg(T('File pronto: mandalo tu, come vuoi.'));
  }
}
function sezione() {
  if ($('foglietti')) return; const vs = $('v-studio'); if (!vs) return;
  const s = document.createElement('section'); s.className = 'band'; s.id = 'foglietti'; s.setAttribute('aria-labelledby', 'fgT');
  s.innerHTML = `<div class="wrap"><h2 id="fgT">${T('Foglietti')}</h2><p class="sub">${T('Per un testo da scrivere: un\'idea per foglietto, poi i mucchi, in ordine; via i doppioni e quello che non serve.')}</p><div id="fgHost"></div></div>`;
  ($('spiega') || $('parole') || vs.lastElementChild).after(s);
  monta($('fgHost'));
}
// scheda «Foglietti» di tesi e progetti: il tavolo è quello del lavoro
const PL = window.PAGINA_LAVORO;
if (PL && PL.registra) for (const tipo of ['tesi', 'progetto']) PL.registra(tipo, 'foglietti', (pan, id) => { const v = PI.lavori.di(id); assicura(id, v ? v.n : '', id); pan.innerHTML = '<div id="fgLav"></div>'; monta(pan.querySelector('#fgLav'), id, true); });
window.addEventListener('hashchange', () => { if (/^#(foglietti|studio)\b/.test(location.hash) && $('fgHost') && stato.host !== $('fgHost')) monta($('fgHost')); });
window.FOGLIETTIUI = { monta, disegna, sezione, stato: () => stato };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sezione); else sezione();
})();
