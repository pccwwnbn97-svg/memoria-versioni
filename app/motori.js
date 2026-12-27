/* Motori comuni per gli atlanti delle facoltà, senza contenuti (li passano i pacchetti).
   - MOTORI.mappa(el, dati): mappa da esplorare a livelli; un nodo si apre in una scheda.
     dati = { livelli: [[id, nome]], nodi: [{ id, liv, nome, breve, lega: [id] }], schede: { id: scheda } }
   - MOTORI.percorso(el, dati): percorso a passi, con chi fa cosa, termini ed errori tipici.
     dati = { fasi: [{ nome, chi, cosa, termini: [[termine, definizione]], errori: [testo], fonte }] }
   - scheda = { titolo, spiegazione, esempio, domanda, flashcard: [domanda, risposta], fonte }
     fonte = { testo, url, verificata: 'AAAA-MM-GG' }
   Si usano da tastiera (pulsanti veri, frecce per spostarsi) e da telefono (colonne che vanno a capo).
   I contenuti sono materiale del corso: restano nella loro lingua (translate="no"); le etichette si traducono. */
window.MOTORI = (function () {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const data = s => s ? s.split('-').reverse().join('/') : '';
// livello dei titoli: sotto il titolo della sezione (h2) si parte da h3, altrimenti da h2, così non si salta nessun livello
const livello = el => { const s = el.closest('section'); return s && s.querySelector('h2') ? 3 : 2; };
function fonte(f) {
  if (!f) return '';
  return `<p class="small mt-fonte"><b>Fonte</b>: ${f.url ? `<a href="${H(f.url)}" target="_blank" rel="noopener" translate="no">${H(f.testo)}</a>` : `<span translate="no">${H(f.testo)}</span>`}${f.verificata ? ` · <span>controllata il</span> ${data(f.verificata)}` : ''}</p>`;
}
function scheda(c, lv) {
  if (!c) return '';
  const a = lv || 3, b = a + 1;
  return `<article class="mt-scheda">
    <h${a} translate="no">${H(c.titolo)}</h${a}>
    <h${b}>Spiegazione</h${b}><p translate="no">${H(c.spiegazione)}</p>
    <h${b}>Esempio</h${b}><p translate="no">${H(c.esempio)}</p>
    <h${b}>Domanda d'esame</h${b}><p translate="no">${H(c.domanda)}</p>
    <h${b}>Flashcard</h${b}><p translate="no"><b>D</b> ${H(c.flashcard[0])}<br><b>R</b> ${H(c.flashcard[1])}</p>
    <div class="row"><button type="button" class="btn sm" data-mt-fc="1">+ Aggiungi alle flashcard</button><span class="small mut" data-mt-ok aria-live="polite"></span></div>
    ${fonte(c.fonte)}</article>`;
}
function aggancioFlashcard(box, c, esame) {
  const b = box.querySelector('[data-mt-fc]'); if (!b) return;
  b.onclick = () => {
    if (!window.PIANO || !window.PIANO.addCard) return;
    // senza un esame scelto, la materia è il pacchetto (es. «Giurisprudenza»): così nel mazzo la carta ha un'etichetta
    window.PIANO.addCard(c.flashcard[0], c.flashcard[1], esame || (window.PACCHETTO && window.PACCHETTO.id) || '', null);
    b.disabled = true; box.querySelector('[data-mt-ok]').textContent = (window.I18N ? window.I18N.t('Aggiunta alle flashcard.') : 'Aggiunta alle flashcard.');
  };
}
// frecce: spostano il fuoco tra i pulsanti di un gruppo
function frecce(cont, sel) {
  cont.addEventListener('keydown', e => {
    if (!/^Arrow(Left|Right|Up|Down)$|^Home$|^End$/.test(e.key)) return;
    const b = [...cont.querySelectorAll(sel)].filter(x => !x.hidden && x.offsetParent !== null || !x.hidden), i = b.indexOf(document.activeElement);
    if (i < 0) return;
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? b.length - 1 : (i + (/Right|Down/.test(e.key) ? 1 : -1) + b.length) % b.length;
    b[n].focus(); e.preventDefault();
  });
}

function mappa(el, d, opz = {}) {
  let liv = '', cur = opz.inizio || '';
  const LV = livello(el);
  el.innerHTML = `<div class="mt-mappa">
    <div class="row mt-filtri" role="group" aria-label="Livelli"><button type="button" class="btn sm" data-liv="" aria-pressed="true">Tutti</button>${d.livelli.map(([id, n]) => `<button type="button" class="btn sm" data-liv="${H(id)}" aria-pressed="false">${H(n)}</button>`).join('')}</div>
    <div class="mt-colonne">${d.livelli.map(([id, n]) => `<section class="mt-col" data-col="${H(id)}"><h${LV}>${H(n)}</h${LV}><div class="mt-nodi">${d.nodi.filter(x => x.liv === id).map(x => `<button type="button" class="mt-nodo" data-nodo="${H(x.id)}" aria-pressed="false"><b translate="no">${H(x.nome)}</b><small translate="no">${H(x.breve)}</small></button>`).join('')}</div></section>`).join('')}</div>
    <div class="mt-panel" aria-live="polite"><p class="mut">Scegli un elemento della mappa per aprire la sua scheda. Con le frecce ti sposti da un elemento all'altro.</p></div>
  </div>`;
  const root = el.querySelector('.mt-mappa'), panel = root.querySelector('.mt-panel');
  const apri = (id, fuoco) => {
    const n = d.nodi.find(x => x.id === id); if (!n) return;
    cur = id;
    root.querySelectorAll('[data-nodo]').forEach(b => { const on = b.dataset.nodo === id, leg = (n.lega || []).includes(b.dataset.nodo); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('mt-on', on); b.classList.toggle('mt-leg', leg); });
    const c = d.schede[id];
    panel.innerHTML = scheda(c, LV) + ((n.lega || []).length ? `<p class="small"><b>Collegato a</b>: ${(n.lega || []).map(k => { const m = d.nodi.find(x => x.id === k); return m ? `<button type="button" class="btn sm" data-vai="${H(k)}" translate="no">${H(m.nome)}</button>` : ''; }).join(' ')}</p>` : '');
    aggancioFlashcard(panel, c, opz.esame);
    if (fuoco) { const h = panel.querySelector('.mt-scheda > :first-child'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    // sul telefono la scheda è sotto la mappa: la si porta in vista
    const r = panel.getBoundingClientRect(); if (fuoco !== false && (r.top > innerHeight || r.bottom < 0) && panel.scrollIntoView) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-nodo],[data-liv],[data-vai]'); if (!b) return;
    if (b.dataset.nodo) apri(b.dataset.nodo, null);
    else if (b.dataset.vai) { apri(b.dataset.vai, false); const t = root.querySelector(`[data-nodo="${b.dataset.vai}"]`); if (t) t.focus(); }
    else {
      liv = b.dataset.liv;
      root.querySelectorAll('[data-liv]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.liv === liv)));
      root.querySelectorAll('[data-col]').forEach(c => { c.hidden = !!liv && c.dataset.col !== liv; });
    }
  });
  frecce(root.querySelector('.mt-colonne'), '[data-nodo]');
  frecce(root.querySelector('.mt-filtri'), '[data-liv]');
  if (cur) apri(cur, false);
  return { apri };
}

function percorso(el, d, opz = {}) {
  let i = 0;
  const A = livello(el), B = A + 1;
  el.innerHTML = `<div class="mt-perc">
    <ol class="mt-passi" role="tablist" aria-label="Fasi">${d.fasi.map((f, k) => `<li role="presentation"><button type="button" role="tab" id="mtp-${opz.id || 'p'}-${k}" data-fase="${k}" aria-selected="${k === 0}" tabindex="${k === 0 ? 0 : -1}"><span class="n">${k + 1}</span> <span translate="no">${H(f.nome)}</span></button></li>`).join('')}</ol>
    <div class="mt-fase" role="tabpanel" tabindex="0"></div>
    <div class="row"><button type="button" class="btn" data-pp="-1">‹ Fase precedente</button><span class="sp"></span><button type="button" class="btn pri" data-pp="1">Fase successiva ›</button></div>
  </div>`;
  const root = el.querySelector('.mt-perc'), pan = root.querySelector('.mt-fase');
  const vai = (k, fuoco) => {
    i = Math.max(0, Math.min(d.fasi.length - 1, k)); const f = d.fasi[i];
    root.querySelectorAll('[data-fase]').forEach(b => { const on = +b.dataset.fase === i; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    pan.setAttribute('aria-labelledby', `mtp-${opz.id || 'p'}-${i}`);
    pan.innerHTML = `<h${A} translate="no">${i + 1}. ${H(f.nome)}</h${A}>
      <h${B}>Chi fa cosa</h${B}><p><b translate="no">${H(f.chi)}</b></p><p translate="no">${H(f.cosa)}</p>
      ${(f.termini || []).length ? `<h${B}>Termini</h${B}><dl class="mt-termini" translate="no">${f.termini.map(([t, x]) => `<dt>${H(t)}</dt><dd>${H(x)}</dd>`).join('')}</dl>` : ''}
      ${(f.errori || []).length ? `<h${B}>Errori tipici</h${B}><ul translate="no">${f.errori.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}
      ${fonte(f.fonte)}`;
    root.querySelector('[data-pp="-1"]').disabled = i === 0; root.querySelector('[data-pp="1"]').disabled = i === d.fasi.length - 1;
    if (fuoco) root.querySelector(`[data-fase="${i}"]`).focus();
  };
  root.addEventListener('click', e => { const b = e.target.closest('[data-fase],[data-pp]'); if (!b) return; if (b.dataset.fase) vai(+b.dataset.fase, false); else vai(i + +b.dataset.pp, false); });
  root.querySelector('.mt-passi').addEventListener('keydown', e => {
    const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (m) { vai((i + m + d.fasi.length) % d.fasi.length, true); e.preventDefault(); }
    if (e.key === 'Home') { vai(0, true); e.preventDefault(); } if (e.key === 'End') { vai(d.fasi.length - 1, true); e.preventDefault(); }
  });
  vai(0, false);
  return { vai };
}

// pagina di un pacchetto: intestazione + sezioni, disegnata alla prima apertura
function pagina(id, o) {
  const L = window.LAB; if (!L) return;
  L['show_' + id] = () => {
    const v = document.getElementById('v-' + id); if (!v || v.dataset.mt) return;
    v.dataset.mt = '1';
    v.innerHTML = `<header class="band top"><div class="wrap"><p class="eyebrow">${H(o.eyebrow || '')}</p><h1>${H(o.titolo)}</h1><p class="sub">${H(o.sub || '')}</p></div></header><main>${o.sezioni.map((s, k) => `<section class="band${k % 2 ? ' soft' : ''}"><div class="wrap">${s.titolo ? `<h2>${H(s.titolo)}</h2>` : ''}${s.intro ? `<p class="mut" style="max-width:70ch">${H(s.intro)}</p>` : ''}<div data-sez="${k}"></div></div></section>`).join('')}</main>`;
    o.sezioni.forEach((s, k) => s.disegna(v.querySelector(`[data-sez="${k}"]`)));
  };
  // la pagina può essere già aperta (link diretto): il router è partito prima che il pacchetto la registrasse
  const v0 = document.getElementById('v-' + id); if (v0 && !v0.hidden) L['show_' + id]();
}
return { mappa, percorso, scheda, pagina, fonte };
})();
