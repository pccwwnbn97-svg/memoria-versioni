/* I luoghi segreti (PLAN-12, punto 5; docs/GIOCO.md, 12). Questo file si carica solo quando nello zaino c'è almeno uno
   degli oggetti che li aprono (web/gioco/avvio.js): prima, nella pagina non c'è nessuna traccia.
   - Isola (barca): due materie unite da un argomento comune, trovato nelle basi («Che cosa ti serve prima»), in «Le mie
     parole» (la stessa parola salvata in due esami) o nelle parole dei titoli degli argomenti. Una domanda sola: «Che cosa
     hanno in comune?». La risposta diventa una nota privata (archivio dei testi privati, raccolta «isole»). Se non c'è
     niente di vero, l'isola aspetta.
   - Grotta degli orologi fermi (corda): la prima carta del mazzo, con la sua data.
   - Porta nella roccia (chiave): un esame di almeno un anno fa, com'era quel giorno (solo dati veri), e tre domande.
   - Radura (flauto): si suona e i Dubbi amici si siedono intorno. Nient'altro.
   Puro dove si può: isola, grotta, porta si provano con require. */
(function (root, f) { const A = f(); if (typeof module === 'object' && module.exports) module.exports = A; else root.GIOCO_ALTROVE = A; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const OGGETTI = { isola: 'barca', grotta: 'corda', porta: 'chiave', radura: 'flauto' };
  const NOMI = { isola: 'L\'isola', grotta: 'La grotta degli orologi fermi', porta: 'La porta nella roccia', radura: 'La radura' };
  const DOMANDE = ['Che cosa ricordi di quel giorno?', 'Che cosa sai adesso che allora non sapevi?', 'Che cosa diresti a chi lo prepara adesso?'];
  // parole che non dicono niente (titoli di ogni materia)
  const VUOTE = new Set(('introduzione generale generali principi principio concetti concetto elementi argomenti argomento capitolo capitoli esercizi esercitazioni '
    + 'ripasso lezione lezioni definire applicazioni fondamenti metodi metodo sistema sistemi analisi teoria struttura strutture funzione funzioni processi modelli '
    + 'modello tecniche tecnica cenni nozioni aspetti problemi esempi seconda secondo terzo ultima ultimi parte prima primo storia laboratorio pratica pratiche '
    + 'introduction general principles chapter chapters exercises review basics overview methods systems theory structure functions models model').split(' '));
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const parole = s => [...new Set(norm(s).split(/[^a-z]+/).filter(w => w.length >= 6 && !VUOTE.has(w)))];
  /* esami: [{ k, n, u: [[titolo, pagine, uid]] }], basi: { uid: { prima: [uid] } }, mie: st.parole, fatte: chiavi delle coppie già risposte
     → { chiave, a: { k, n, t }, b: { k, n, t }, perche: 'basi'|'parole'|'argomenti', parola } | null */
  function isola({ esami, basi, mie, fatte }) {
    const E = (esami || []).filter(e => e && e.k && e.n), per = new Map(E.map(e => [e.k, e]));
    const diUid = new Map(); for (const e of E) for (const u of e.u || []) if (u && u[2] && !/^Argomenti da definire/.test(u[0])) diUid.set(u[2], { k: e.k, t: u[0] });
    const via = new Set(fatte || []), C = [];
    const coppia = (x, y, perche, parola) => {
      if (!x || !y || x.k === y.k) return; const ex = per.get(x.k), ey = per.get(y.k); if (!ex || !ey || norm(ex.n) === norm(ey.n)) return;
      const [a, b] = x.k < y.k ? [x, y] : [y, x], chiave = a.k + '|' + b.k;
      C.push({ chiave, a: { k: a.k, n: per.get(a.k).n, t: a.t }, b: { k: b.k, n: per.get(b.k).n, t: b.t }, perche, parola: parola || '' });
    };
    // 1. le basi scritte da te
    for (const [A, v] of Object.entries(basi || {}).sort()) for (const B of (v && v.prima) || []) coppia(diUid.get(A), diUid.get(B), 'basi');
    // 2. la stessa parola salvata in due esami
    const G = new Map();
    for (const v of Object.values(mie || {})) if (v && !v.via && v.k && v.ex && per.has(v.ex)) { if (!G.has(v.k)) G.set(v.k, []); G.get(v.k).push(v); }
    for (const [k, L] of [...G.entries()].sort()) { const es = [...new Map(L.map(v => [v.ex, v])).values()]; if (es.length >= 2) coppia({ k: es[0].ex, t: es[0].p }, { k: es[1].ex, t: es[1].p }, 'parole', es[0].p || k); }
    // 3. una parola vera nei titoli di due materie (la più rara prima)
    const W = new Map();
    for (const [, x] of diUid) for (const w of parole(x.t)) { if (!W.has(w)) W.set(w, new Map()); if (!W.get(w).has(x.k)) W.get(w).set(x.k, x); }
    for (const [w, m] of [...W.entries()].filter(([, m]) => m.size >= 2).sort((a, b) => a[1].size - b[1].size || a[0].localeCompare(b[0]))) { const L = [...m.values()]; coppia(L[0], L[1], 'argomenti', w); }
    return C.find(c => !via.has(c.chiave)) || null;
  }
  /* la prima carta del mazzo (la più vecchia con una data), non tolta → { k, q, at } | null */
  function grotta(cards) {
    const L = Object.entries(cards || {}).filter(([, c]) => c && !c.del && c.q && D.test(c.at || '')).sort((a, b) => a[1].at.localeCompare(b[1].at) || a[0].localeCompare(b[0]));
    return L.length ? { k: L[0][0], q: String(L[0][1].q), at: L[0][1].at } : null;
  }
  const meno = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  /* un esame superato almeno un anno fa: ogni settimana un altro, se ce n'è più d'uno → { k, n, d, cfu, voto } | null */
  function porta(superati, oggi) {
    const L = (superati || []).filter(x => x && x.k && D.test(x.d || '') && x.d <= meno(oggi, 365)).sort((a, b) => a.d.localeCompare(b.d) || String(a.k).localeCompare(String(b.k)));
    if (!L.length) return null;
    const [y, m, d] = oggi.split('-').map(Number), sett = Math.floor(Date.UTC(y, m - 1, d) / (7 * 864e5));
    const x = L[sett % L.length]; return { k: x.k, n: x.n || x.k, d: x.d, cfu: x.cfu, voto: x.voto };
  }
  // la nota dell'isola, nell'archivio privato
  function pulisciNota(x) {
    if (!x || typeof x !== 'object') return null;
    const testo = String(x.testo == null ? '' : x.testo).slice(0, 4000).trim(); if (!testo || !D.test(x.scritta || '')) return null;
    const c = String(x.coppia || '').slice(0, 250); if (!/^[^|]{1,120}\|[^|]{1,120}$/.test(c)) return null;
    return { testo, scritta: x.scritta, coppia: c, parola: String(x.parola || '').slice(0, 80) };
  }
  const api = { OGGETTI, NOMI, DOMANDE, isola, grotta, porta, pulisciNota, parole };
  if (typeof window === 'undefined' || !window.document || !window.GIOCO) return api;

  /* ---------- nella pagina ---------- */
  const G = window.GIOCO;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const ha = o => !!(G.stato().oggetti || {})[o];
  // in PhD, Curiosi e Concorsi solo il campo e le missioni (PLAN-12, punto 10)
  const aperti = () => studente() ? Object.keys(OGGETTI).filter(l => ha(OGGETTI[l])) : [];
  const giorno = d => { try { const [y, m, g] = d.split('-').map(Number); return new Date(y, m - 1, g).toLocaleDateString(document.documentElement.lang || 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
  const PV = () => window.PRIVATO;
  const note = () => { const pv = PV(); if (!pv || !pv.dati) return []; const d = pv.dati(); return d.cifrato ? [] : (d.isole || []); };
  function datiIsola() {
    const PI = window.PIANO || {}, E = PI.E || {}, st = PI.st || {};
    return isola({ esami: Object.keys(E).map(k => ({ k, n: E[k].n, u: E[k].u })), basi: st.basi, mie: st.parole, fatte: note().map(x => x.coppia) });
  }
  const DISEGNI = {
    isola: '<ellipse cx="0" cy="6" rx="14" ry="5" class="ga-acqua"/><path d="M-8 5 Q0 -4 8 5 Z" class="ga-isola"/><path d="M1 3 V-9 M1 -9 q-6 1 -8 4 M1 -9 q6 1 8 4" class="ga-palma"/>',
    grotta: '<path d="M-13 9 Q-12 -10 0 -11 Q12 -10 13 9 Z" class="ga-roccia"/><path d="M-6 9 Q-6 -3 0 -4 Q6 -3 6 9 Z" class="ga-buio"/><circle cx="0" cy="3" r="2.4" class="ga-orologio"/><path d="M0 3 v-1.6 M0 3 h1.3" class="ga-lancette"/>',
    porta: '<path d="M-13 9 L-10 -9 L10 -10 L13 9 Z" class="ga-roccia"/><path d="M-5 9 V-3 Q0 -8 5 -3 V9 Z" class="ga-porta"/><circle cx="3" cy="3" r="1" class="ga-maniglia"/>',
    radura: '<ellipse cx="0" cy="5" rx="14" ry="5" class="ga-prato"/><path d="M-10 4 v-6 M-8 4 v-4 M9 4 v-7 M7 4 v-4" class="ga-erba"/><circle cx="0" cy="2" r="2" class="ga-fiore"/>'
  };
  // sulla mappa: un segno per luogo, ai margini, solo se l'oggetto c'è
  function sullaMappa(L) {
    const A = aperti(); if (!A.length) return '';
    const pos = { isola: [26, L.H - 34], grotta: [26, L.H * 0.45], porta: [L.W - 26, L.H * 0.4], radura: [L.W - 26, L.H - 40] };
    return A.map(l => `<g class="gi-tocco ga-luogo" tabindex="0" role="button" data-galuogo="${l}" aria-label="${H(T(NOMI[l]))}" transform="translate(${pos[l][0].toFixed(1)} ${pos[l][1].toFixed(1)})"><title>${H(T(NOMI[l]))}</title><rect x="-16" y="-14" width="32" height="28" class="gi-area"/>${DISEGNI[l]}</g>`).join('');
  }
  function elenco(box) {
    box.querySelectorAll('.ga-elenco').forEach(x => x.remove());
    const A = aperti(); if (!A.length) return;
    const ul = box.querySelector('.mp-elenco'); if (!ul) return;
    const el = document.createElement('div'); el.className = 'small gi ga-elenco';
    el.innerHTML = A.map(l => `<button type="button" class="lnk small" data-galuogo="${l}">${H(T(NOMI[l]))}</button>`).join(' · ');
    ul.after(el);
  }
  let dlg = null, quale = '', suona = false;
  function corpo(l) {
    if (l === 'isola') {
      const I = datiIsola();
      if (!I) return `<p>${H(T('L\'isola aspetta.'))}</p>`;
      return `<p class="ga-coppia"><b>${H(I.a.n)}</b> · ${H(I.a.t)}<br><b>${H(I.b.n)}</b> · ${H(I.b.t)}</p>
        <form data-gaisola="${H(I.chiave)}" data-gaparola="${H(I.parola)}"><label>${H(T('Che cosa hanno in comune?'))}<textarea name="r" rows="3" maxlength="4000"></textarea></label>
        <div class="row"><button type="submit" class="btn sm pri">${H(T('Scrivi la nota'))}</button></div><p class="small mut">${H(T('Resta su questo dispositivo, come le lettere.'))}</p></form>`
        + (note().length ? `<details class="small"><summary>${H(T('Le note dell\'isola'))}</summary><ul>${note().map(x => `<li>${H(x.testo)} <span class="mut">(${H(giorno(x.scritta))})</span></li>`).join('')}</ul></details>` : '');
    }
    if (l === 'grotta') {
      const PI = window.PIANO || {}, g = grotta(PI.cardsAll ? PI.cardsAll() : (PI.st || {}).cards);
      if (!g) return `<p>${H(T('Gli orologi sono fermi. Qui non c\'è ancora niente.'))}</p>`;
      return `<p class="small mut">${H(T('La prima carta del tuo mazzo'))} · ${H(giorno(g.at))}</p><blockquote class="ga-carta">${H(g.q)}</blockquote>`;
    }
    if (l === 'porta') {
      const NSP = window.NS_PROFILE || {}, p = porta(NSP.superati, G.oggi());
      if (!p) return `<p>${H(T('La porta è chiusa. Si apre con un esame di almeno un anno fa.'))}</p>`;
      return `<p><b>${H(p.n)}</b><br><span class="small">${H(giorno(p.d))}${p.cfu ? ' · ' + H(p.cfu) + ' CFU' : ''}</span></p>`
        + (p.voto ? `<details class="small"><summary>${H(T('Mostra il voto'))}</summary>${H(p.voto)}</details>` : '')
        + `<ul class="ga-domande">${DOMANDE.map(q => `<li>${H(T(q))}</li>`).join('')}</ul>`;
    }
    if (l === 'radura') {
      let amici = []; try { amici = window.GIOCO_DUBBIARIO ? window.GIOCO_DUBBIARIO.tutti().filter(d => d.stato === 'amico').slice(0, 10) : []; } catch (e) { amici = []; }
      const SV = (window.GIOCO_DUBBI && window.GIOCO_DUBBI.SVG) || {};
      const giro = amici.map((a, i) => { const t = Math.PI * 2 * i / Math.max(1, amici.length), r = suona ? 52 : 120; return `<g class="ga-amico" transform="translate(${(160 + Math.cos(t) * r).toFixed(1)} ${(95 + Math.sin(t) * r * 0.45).toFixed(1)}) scale(.8)">${SV[a.specie] || SV.nebbiolo || ''}</g>`; }).join('');
      return `<svg class="ga-scena${suona ? ' suona' : ''}" viewBox="0 0 320 170" aria-hidden="true"><rect width="320" height="170" class="ga-cielo"/><ellipse cx="160" cy="110" rx="150" ry="50" class="ga-prato"/>${giro}<g transform="translate(160 92)"><path d="M-10 6 L10 -6" class="ga-flauto"/>${suona ? '<path d="M14 -14 v-8 l5 -2 v8 M-16 -16 v-7 l4 -1 v7" class="ga-note"/>' : ''}</g></svg>
        <div class="row"><button type="button" class="btn sm" data-gasuona="" aria-pressed="${suona}">${H(T(suona ? 'Smetti di suonare' : 'Suona il flauto'))}</button></div>`;
    }
    return '';
  }
  function disegna() { if (dlg && quale) dlg.innerHTML = `<div class="row"><h2>${H(T(NOMI[quale]))}</h2><span class="sp"></span><button type="button" class="btn sm" data-gachiudi="">${H(T('Chiudi'))}</button></div>${corpo(quale)}`; }
  function apri(l) {
    if (!aperti().includes(l)) return;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi ga'; document.body.append(dlg); }
    quale = l; suona = false; dlg.setAttribute('aria-label', T(NOMI[l])); disegna();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function chiudi() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } quale = ''; }
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    const l = t.closest('[data-galuogo]'); if (l) { e.preventDefault(); apri(l.dataset.galuogo); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t.closest('[data-gachiudi]')) { chiudi(); return; }
    if (t.closest('[data-gasuona]')) { suona = !suona; disegna(); }
  });
  document.addEventListener('keydown', e => { const l = e.target.closest && e.target.closest('g[data-galuogo]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); apri(l.dataset.galuogo); } });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('[data-gaisola]')) return;
    e.preventDefault();
    const testo = f.querySelector('textarea').value.trim(), pv = PV(); if (!testo || !pv) return;
    const nota = pulisciNota({ testo, scritta: G.oggi(), coppia: f.dataset.gaisola, parola: f.dataset.gaparola }); if (!nota) return;
    pv.cambia(d => { d.isole = (d.isole || []).concat([Object.assign({ id: 'isola-' + Date.now().toString(36), mod: Date.now() }, nota)]); }).then(() => disegna());
  });
  const strato = { sullaMappa, elenco };
  (window.GIOCO_STRATI = window.GIOCO_STRATI || []).push(strato);
  G.avvisa();
  return Object.assign(api, { apri, chiudi, aperti });
});
