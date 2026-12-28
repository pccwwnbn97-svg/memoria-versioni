/* Modifica degli esami dal Profilo, senza passare dalle Impostazioni.
   - «Esami da fare»: nome, nome breve, CFU, modalità, cartella, appelli e moduli (nome, CFU, voto, data, cartella, appelli).
   - «Esami fatti»: nome, CFU, voto, data, cartella e moduli.
   - «Unisci esami dello stesso insegnamento»: due o più esami da fare diventano un esame con un modulo per ciascuno;
     ogni modulo tiene i suoi argomenti (stessi codici: progressi, flashcard e sessioni restano).
   Salva sul profilo (server/setup.js: setup/esame, setup/unisci) e ricarica la pagina. */
(() => {
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NSP = window.NS_PROFILE || {};
const MO = window.MODULI, CF = window.CFU;
const esempio = () => !(window.NS && window.NS.api) || (window.NS_INFO && window.NS_INFO.isExample);
const ricarica = () => (window.nsRicarica || (() => location.reload()))();
const optCfu = (v, max) => MO ? MO.opzioniCfu(v, max) : '';
const optVoto = v => MO ? MO.opzioniVoto(v) : '';
const DATA = /^\d{4}-\d{2}-\d{2}$/;

const date = (l, nome) => `<div class="esm-ap" data-aplist="${nome}">${(l || []).map(d => `<input type="date" value="${H(d)}" aria-label="Appello">`).join('')}<button type="button" class="btn nsob-mini" data-apadd="1">+ Appello</button></div>`;
const campo = (t, html) => `<label class="esm-f"><span class="small mut">${t}</span>${html}</label>`;

// stato, CFU, voto e data: stesso pezzo di tutte le pagine (web/statomoduli.js)
const SM = window.STATOMOD;
function rigaModulo(m, sup) {
  const st = SM.statoModulo(m);
  return `<div class="esm-mod${st === 'sup' ? ' sup' : ''}">
    ${campo('Nome del modulo', `<input data-m="n" value="${H(m.n)}" aria-label="Nome del modulo">`)}
    ${campo('CFU', SM.menuCfu(m.cfu, 'data-m="cfu"', 'CFU del modulo'))}
    ${campo('Stato', SM.menuStato(st, 'data-m="stato"', 'Stato del modulo'))}
    ${SM.votoData(m, 'data-m="voto"', 'data-m="d"', m.n)}
    ${campo('Cartella', `<input data-m="cartella" value="${H(m.cartella || '')}" placeholder="cartella del modulo (facoltativa)" aria-label="Cartella del modulo">`)}
    ${sup || st !== 'prep' ? '' : `<div class="esm-f"><span class="small mut">Appelli del modulo</span>${date(m.appelli || (m.exam ? [m.exam] : []), 'mod')}</div>`}
    <button type="button" class="btn nsob-del" data-mdel="1" aria-label="Togli il modulo">✕</button>
  </div>`;
}
const moduliBox = (M, sup, x) => `<div class="esm-mods"><span class="small mut">Moduli</span> ${x ? SM.etichetta(x) : ''}${x && SM.avvisoSomma(x) ? `<p class="small nsob-avv" role="status">${H(SM.avvisoSomma(x))}</p>` : ''}${(M || []).map(m => rigaModulo(m, sup)).join('')}
  <button type="button" class="btn" data-madd="${sup ? 'sup' : 'esame'}">+ Aggiungi modulo</button>
  <p class="small mut">Un esame con più docenti o parti: un modulo per ciascuno, ognuno con CFU, voto e cartella. Con due o più moduli gli appelli si scelgono nei moduli.</p></div>`;

// i docenti dell'esame: nel profilo «docenti» va da cognome (minuscolo) a esame
const docentiDi = k => Object.entries(NSP.docenti || {}).filter(([, v]) => v === k).map(([c]) => c.replace(/(^|[\s'-])\p{L}/gu, m => m.toUpperCase())).join(', ');
function schedaEsame(k) {
  const x = NSP.esami[k], M = (x.moduli || []);
  return `<details class="esm" data-k="${H(k)}"><summary><i style="background:${H(x.c || '#3d6fe0')}"></i><b>${H(x.n)}</b> <span class="small mut">${x.cfu ? `${H(CF ? CF.mostra(x.cfu) : x.cfu)} CFU` : 'CFU da indicare'}</span>${M.length ? ` <span class="small mut">${M.length} moduli</span>` : ''}</summary>
    <div class="esm-g">
      ${campo('Nome dell\'esame', `<input data-c="n" value="${H(x.n)}" aria-label="Nome dell'esame">`)}
      ${campo('Nome breve', `<input data-c="k" value="${H(x.k || '')}" maxlength="20" aria-label="Nome breve">`)}
      ${campo('CFU', `<select data-c="cfu" aria-label="CFU">${optCfu(x.cfu, 60)}</select>`)}
      ${campo('Modalità', `<input data-c="fmt" value="${H(x.fmt || '')}" aria-label="Modalità">`)}
      ${campo('Cartella del materiale', `<input data-c="cartella" value="${H(x.cartella || '')}" aria-label="Cartella del materiale">`)}
      ${campo('Docenti', `<input data-c="docenti" value="${H(docentiDi(k))}" placeholder="cognomi, separati da virgola" aria-label="Docenti">`)}
    </div>
    ${M.length >= 2 ? '' : `<div class="esm-f"><span class="small mut">Appelli</span>${date(x.appelli || [], 'esame')}</div>`}
    ${moduliBox(M, false, x)}
    <div class="row"><button type="button" class="btn" data-salva="esame">Salva</button><button type="button" class="btn" data-annulla="1">Annulla</button><span class="small" data-msg role="status"></span></div>
  </details>`;
}
function schedaSup(f) {
  return `<details class="esm" data-sup="${H(f.k)}"><summary><b>${H(f.n)}</b>${f.voto ? ` <span class="small mut">${H(f.voto)}</span>` : ''} <span class="small mut">${H(CF ? CF.mostra(f.cfu || 0) : f.cfu)} CFU</span></summary>
    <div class="esm-g">
      ${campo('Nome dell\'esame', `<input data-c="n" value="${H(f.n)}" aria-label="Nome dell'esame">`)}
      ${campo('CFU', `<select data-c="cfu" aria-label="CFU">${optCfu(f.cfu, 60)}</select>`)}
      ${campo('Voto', `<select data-c="voto" aria-label="Voto">${optVoto(f.voto)}</select>`)}
      ${campo('Data', `<input type="date" data-c="d" value="${H(f.d || '')}" aria-label="Data">`)}
      ${campo('Cartella del materiale', `<input data-c="cartella" value="${H(f.cartella || '')}" aria-label="Cartella del materiale">`)}
    </div>
    ${moduliBox(f.moduli, true, f)}
    <div class="row"><button type="button" class="btn" data-salva="sup">Salva</button><button type="button" class="btn" data-annulla="1">Annulla</button><span class="small" data-msg role="status"></span></div>
  </details>`;
}
function unisciBox() {
  const ks = (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => NSP.esami[k]);
  if (ks.length < 2) return '';
  return `<div class="esm-uni" id="esUni"><h3>Unisci esami dello stesso insegnamento</h3>
    <p class="small mut">Due esami che sono un solo insegnamento (per esempio due docenti dello stesso corso) diventano un esame con un modulo per ciascuno. Argomenti, progressi e flashcard restano, ognuno nel suo modulo.</p>
    <div class="esm-ks">${ks.map(k => `<label class="small"><input type="checkbox" data-uk="${H(k)}"> <span translate="no">${H(NSP.esami[k].n)}</span></label>`).join('')}</div>
    ${campo('Nome dell\'insegnamento', `<input data-unome="1" aria-label="Nome dell'insegnamento">`)}
    <div class="row"><button type="button" class="btn" data-unisci="1">Unisci</button><span class="small" data-msg role="status"></span></div></div>`;
}

function render() {
  const a = $('esMod'), b = $('esModF');
  if (a) {
    const ks = (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => (NSP.esami || {})[k]);
    a.innerHTML = `<h2>Modifica gli esami</h2><p class="small mut">Nome, CFU, cartella, appelli e moduli si cambiano qui. Con «Salva» la pagina si aggiorna.</p>${ks.map(schedaEsame).join('') || '<p class="small mut">Nessun esame da fare.</p>'}${unisciBox()}`;
  }
  if (b) {
    const S = (NSP.superati || []).filter(f => !f.idoneita);
    b.innerHTML = `<h2>Modifica gli esami fatti</h2><p class="small mut">Voto, data, CFU, cartella e moduli. Con «Salva» la pagina si aggiorna.</p>${S.map(schedaSup).join('') || '<p class="small mut">Nessun esame superato.</p>'}`;
  }
}

const leggiDate = box => box ? [...box.querySelectorAll('input[type=date]')].map(i => i.value).filter(v => DATA.test(v)) : [];
function leggiModuli(card, sup) {
  return [...card.querySelectorAll('.esm-mod')].map(r => {
    const g = n => { const i = r.querySelector(`[data-m="${n}"]`); return i ? (i.type === 'checkbox' ? i.checked : i.value.trim()) : ''; };
    const m = { n: g('n'), cfu: g('cfu') === '__altro' ? '' : g('cfu'), cartella: g('cartella') }, st = g('stato') || (sup ? 'sup' : 'prep');
    if (st === 'sup') { m.sup = true; if (g('voto')) m.voto = g('voto'); if (g('d')) m.d = g('d'); }
    if (st === 'no') m.no = true;
    if (!sup) { const ap = leggiDate(r.querySelector('[data-aplist]')); if (ap.length) { m.appelli = ap; m.exam = ap.find(d => d >= oggi()) || ap[ap.length - 1]; } }
    return m;
  }).filter(m => m.n);
}
function oggi() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
function leggi(card, sup) {
  const c = {};
  for (const i of card.querySelectorAll('.esm-g [data-c]')) c[i.dataset.c] = i.value.trim();
  c.moduli = leggiModuli(card, sup);
  if (!sup) {
    const ap = leggiDate(card.querySelector(':scope > .esm-f [data-aplist]'));
    if (c.moduli.length < 2) { c.appelli = ap; c.exam = ap.find(d => d >= oggi()) || ''; }
  }
  return c;
}
async function salva(card, sup) {
  const msg = card.querySelector('[data-msg]');
  if (esempio()) { msg.textContent = 'Nel profilo d\'esempio gli esami non si modificano: crea il tuo profilo dalle Impostazioni.'; return; }
  const c = leggi(card, sup);
  if (!c.n) { msg.textContent = 'Il nome dell\'esame non può restare vuoto.'; return; }
  try {
    await window.NS.api('setup/esame', sup ? { sup: card.dataset.sup, campi: c } : { k: card.dataset.k, campi: c });
    msg.textContent = 'Salvato.';
    ricarica();
  } catch (e) { msg.textContent = (e && e.message) || String(e); }
}
async function unisci(box) {
  const msg = box.querySelector('[data-msg]');
  const a = [...box.querySelectorAll('[data-uk]:checked')].map(i => i.dataset.uk);
  if (a.length < 2) { msg.textContent = 'Scegli almeno due esami da unire.'; return; }
  if (esempio()) { msg.textContent = 'Nel profilo d\'esempio gli esami non si modificano: crea il tuo profilo dalle Impostazioni.'; return; }
  const nome = box.querySelector('[data-unome]').value.trim();
  const q = 'Unisco gli esami scelti in un esame con moduli? Argomenti e progressi restano.';
  if (!confirm(window.I18N ? window.I18N.t(q) : q)) return;
  try { await window.NS.api('setup/unisci', { a, nome }); msg.textContent = 'Uniti.'; ricarica(); }
  catch (e) { msg.textContent = (e && e.message) || String(e); }
}

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const card = t.closest('.esm'), box = t.closest('#esUni');
  if (!card && !box) return;
  if (t.dataset.apadd) { const i = document.createElement('input'); i.type = 'date'; i.setAttribute('aria-label', window.I18N ? window.I18N.t('Appello') : 'Appello'); t.before(i); i.focus(); return; }
  if (t.dataset.madd) {
    // l'ultimo modulo propone i CFU che mancano al totale dell'esame
    const c = leggi(card, t.dataset.madd === 'sup'), r = SM.cfuMancanti({ cfu: c.cfu, moduli: [...c.moduli, {}] }, c.moduli.length);
    t.insertAdjacentHTML('beforebegin', rigaModulo({ n: '', cfu: r || '', sup: t.dataset.madd === 'sup' || undefined }, t.dataset.madd === 'sup')); return;
  }
  if (t.dataset.mdel) { t.closest('.esm-mod').remove(); return; }
  if (t.dataset.annulla) { if (card && card.closest('#exPan') && window.ESAME) window.ESAME.render(); else render(); return; }
  if (t.dataset.salva) { salva(card, t.dataset.salva === 'sup'); return; }
  if (t.dataset.unisci) unisci(box);
});
document.addEventListener('change', e => {
  // stato del modulo: togliere «Superato» con voto o data chiede conferma (senza conferma non cambia niente)
  const t = e.target; if (!t.closest || !t.closest('.esm-mod') || t.dataset.m !== 'stato') return;
  const r = t.closest('.esm-mod'), card = r.closest('.esm'), sup = !!(card && card.dataset.sup);
  const g = n => { const i = r.querySelector(`[data-m="${n}"]`); return i ? i.value.trim() : ''; };
  const ap = leggiDate(r.querySelector('[data-aplist]'));
  const prima = Object.assign({ n: g('n'), cfu: g('cfu'), cartella: g('cartella') }, ap.length ? { appelli: ap } : {}, r.classList.contains('sup') ? { sup: true, voto: g('voto') || undefined, d: g('d') || undefined } : {});
  const n = SM.cambiaModulo(prima, t.value, SM.conferma);
  r.outerHTML = rigaModulo(n || prima, sup);
});
render();
window.ESAMIEDIT = { render, leggi, scheda: (k, aperta) => NSP.esami && NSP.esami[k] ? schedaEsame(k).replace('<details class="esm"', aperta ? '<details open class="esm"' : '<details class="esm"') : '' };
})();
