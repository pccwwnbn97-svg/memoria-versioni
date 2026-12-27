/* Pacchetto «su misura»: la pagina «Concetti chiave».
   1. Si scrive il proprio corso di studi o la propria professione (e, se si vuole, materie o temi da includere).
   2. L'IA prepara il catalogo: 5-7 aree, ognuna con i concetti fondamentali.
   3. Ogni concetto si apre in una scheda interattiva, generata alla prima apertura e poi salvata:
      racconto a passi, elementi chiave da esplorare, un caso concreto, errori comuni, quiz, concetti collegati.
   Le schede diventano flashcard con un tocco. Dati salvati come il resto dell'app, in lab/misura. */
(function () {
const L = window.LAB;
/* attivo col pacchetto «misura», oppure come pagina in più accanto a un altro pacchetto (window.MISURA_EXTRA) */
/* window.MISURA_PAGINE: più pagine dello stesso tipo, ognuna con vista, dati e istruzioni all'IA sue
   (es. professioni sanitarie: «Concetti chiave» e «Procedure e meccanismi») */
const PAG = Array.isArray(window.MISURA_PAGINE) ? window.MISURA_PAGINE : ((window.PACCHETTO && window.PACCHETTO.id === 'misura') || window.MISURA_EXTRA) ? [{}] : [];
if (!L || !PAG.length) return;
PAG.forEach(crea);
function crea(P0) {
const P = Object.assign({
  view: 'concetti', store: 'lab/misura', px: 'mz', titolo: 'Concetti chiave', eyebrow: 'Pacchetto su misura', cosa: 'concetti chiave',
  sub: 'Il catalogo dei concetti del tuo campo, preparato dalla tua IA: ogni concetto diventa una scheda da esplorare.',
  catalogo: 'Organizza in 5-7 aree, ognuna con 5-8 concetti fondamentali: le cose che chi studia o lavora in questo campo deve capire davvero (principi, meccanismi, procedure, modelli, casi tipici, strumenti).',
  scheda: '', h: ['Il racconto', 'Gli elementi chiave', 'Un caso concreto']
}, P0);
const H = L.H, $ = id => document.getElementById(id);
const NSP = window.NS_PROFILE || {};
const LIV = [['base', 'Base: per iniziare da zero'], ['universitario', 'Universitario'], ['professionale', 'Professionale: per chi ci lavora']];
const M = L.store(P.store, () => ({ titolo: '', ambito: '', livello: '', focus: '', aree: [], schede: {}, prog: {} }));
const ambito0 = () => M.data.ambito || NSP.ambito || (NSP.modalita === 'phd' && NSP.dottorato && NSP.dottorato.progetto) || NSP.corsoDiLaurea || '';
const livello0 = () => M.data.livello || (NSP.modalita === 'curioso' ? 'base' : 'universitario');
const esami = () => { const E = NSP.esami || (window.PIANO && window.PIANO.E) || {}; return Object.values(E).map(e => e && (e.n || e.k)).filter(Boolean); };
const ui = { cur: null, passo: 0, parte: -1, q: '', busy: false };

const allC = () => M.data.aree.flatMap(a => a.concetti.map(c => Object.assign({ area: a.titolo }, c)));
const byId = id => allC().find(c => c.id === id);
const byTitle = t => { const n = String(t || '').trim().toLowerCase(); return allC().find(c => c.titolo.toLowerCase() === n); };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

/* ---------- 1. impostazione e catalogo ---------- */
function setupHtml(again) {
  const fz = M.data.focus || esami().join(', ');
  return `<form class="card mz-setup" id="${P.px}Set">
    <h2>${again ? 'Cambia campo o rigenera il catalogo' : 'Di che cosa ti occupi?'}</h2>
    <p class="mut">Scrivi il tuo corso di studi o la tua professione: l'IA prepara le aree e i concetti chiave, e per ognuno una scheda interattiva con racconto, esempio e quiz.</p>
    <label for="${P.px}A">Corso di studi o professione</label>
    <input id="${P.px}A" required value="${H(ambito0())}" placeholder="Es. Giurisprudenza, Infermieristica, Ingegneria civile, commercialista, Liceo classico">
    <label for="${P.px}L">Livello</label>
    <select id="${P.px}L">${LIV.map(([k, t]) => `<option value="${k}" ${livello0() === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <label for="${P.px}F">Materie, esami o temi da includere (facoltativo)</label>
    <textarea id="${P.px}F" rows="2" placeholder="Es. diritto privato, procedura civile, contratti">${H(fz)}</textarea>
    ${again ? '<p class="mut small">Il catalogo nuovo sostituisce quello attuale. Le schede dei concetti con lo stesso titolo restano. Per ripartire da zero usa «Azzera la pagina».</p>' : ''}
    <p class="msg" id="${P.px}Msg" aria-live="polite"></p>
    <div class="row"><button class="btn pri" type="submit">${again ? 'Rigenera il catalogo' : 'Prepara il mio pacchetto'}</button>${again ? `<button class="btn" type="button" id="${P.px}No">Annulla</button>` : ''}</div>
  </form>`;
}

async function genera() {
  const ambito = str($(P.px + 'A').value, 120), livello = $(P.px + 'L').value, focus = str($(P.px + 'F').value, 600), msg = $(P.px + 'Msg');
  if (!ambito) { msg.textContent = 'Scrivi il tuo corso di studi o la tua professione.'; return; }
  await L.busy(document.querySelector('#' + P.px + 'Set button[type=submit]'), msg, async () => {
    msg.textContent = 'Preparo le aree e i concetti chiave… (circa un minuto)';
    /* il materiale del corso di chi usa l'app, se l'ha importato: il catalogo segue il suo programma */
    const ctx = L.corsoCtx ? await L.corsoCtx(`${ambito} ${focus} ${P.cosa}`, 8).catch(() => null) : null;
    const r = await L.askJson(`Prepara il catalogo dei ${P.cosa} per: «${ambito}». Livello: ${(LIV.find(x => x[0] === livello) || LIV[1])[1]}.${focus ? ' Includi in particolare: ' + focus + '.' : ''}
${P.catalogo} Titoli brevi (al massimo 6 parole), senza ripetizioni tra aree. Solo contenuti corretti e verificabili, in italiano.
Rispondi solo con JSON: {"titolo":"nome breve del campo","aree":[{"titolo":"…","descrizione":"1 frase","concetti":[{"titolo":"…","breve":"1 frase che dice di che cosa si tratta"}]}]}${L.corsoPrompt ? L.corsoPrompt(ctx) : ''}`);
    const aree = (Array.isArray(r && r.aree) ? r.aree : []).slice(0, 8).map((a, i) => ({
      id: 'a' + (i + 1), titolo: str(a && a.titolo, 80) || 'Area ' + (i + 1), descr: str(a && a.descrizione, 240),
      concetti: (Array.isArray(a && a.concetti) ? a.concetti : []).slice(0, 10).map(c => ({ id: 'c' + L.uid(), titolo: str(c && c.titolo, 80), breve: str(c && c.breve, 240) })).filter(c => c.titolo)
    })).filter(a => a.concetti.length);
    if (!aree.length) throw { code: 'invalid_json' };
    // le schede già scritte restano, se il concetto ha lo stesso titolo
    const old = {}; for (const c of allC()) if (M.data.schede[c.id]) old[c.titolo.toLowerCase()] = [M.data.schede[c.id], M.data.prog[c.id]];
    const schede = {}, prog = {};
    for (const a of aree) for (const c of a.concetti) { const o = old[c.titolo.toLowerCase()]; if (o) { schede[c.id] = o[0]; if (o[1]) prog[c.id] = o[1]; } }
    Object.assign(M.data, { titolo: str(r.titolo, 80) || ambito, ambito, livello, focus, aree, schede, prog });
    M.save(); ui.cur = null; ui.again = false; render();
  });
}

/* ---------- 2. scheda di un concetto ---------- */
async function scheda(id, nuova) {
  const c = byId(id); if (!c) return;
  ui.cur = id; ui.passo = 0; ui.parte = -1;
  if (M.data.schede[id] && !nuova) { render(); focusScheda(); return; }
  ui.busy = true; render(); focusScheda();
  const vicini = allC().filter(x => x.id !== id).map(x => x.titolo).slice(0, 60).join('; ');
  try {
    const ctx = L.corsoCtx ? await L.corsoCtx(`${c.titolo} ${c.breve}`, 6).catch(() => null) : null;
    const r = await L.askJson(`Spiega il concetto «${c.titolo}» (${c.breve}) dell'area «${c.area}», nel campo «${M.data.ambito}», livello ${(LIV.find(x => x[0] === M.data.livello) || LIV[1])[1]}. Italiano chiaro, contenuti corretti e verificabili: se qualcosa dipende da norme o linee guida che cambiano, dillo.
Altri concetti del catalogo: ${vicini}.${P.scheda ? '\n' + P.scheda : ''}
Rispondi solo con JSON: {"sintesi":"2 frasi","passi":[{"titolo":"…","testo":"3-5 frasi"}],"parti":[{"nome":"…","ruolo":"1-2 frasi"}],"esempio":"un caso concreto e realistico, 3-5 frasi","errori":["…"],"quiz":[{"domanda":"…","opzioni":["…","…","…","…"],"giusta":0,"spiegazione":"…"}],"collegati":["titolo esatto di un concetto del catalogo"]}
passi: 4-6, raccontano il concetto dall'inizio alla fine. parti: 3-6 elementi o componenti chiave. errori: 2-3 confusioni tipiche. quiz: 3 domande. collegati: 2-4.${L.corsoPrompt ? L.corsoPrompt(ctx) : ''}`);
    if (!r || !Array.isArray(r.passi) || !r.passi.length) throw { code: 'invalid_json' };
    M.data.schede[id] = {
      sintesi: str(r.sintesi, 600),
      passi: r.passi.slice(0, 8).map(p => ({ titolo: str(p && p.titolo, 100), testo: str(p && p.testo, 1500) })).filter(p => p.testo),
      parti: (Array.isArray(r.parti) ? r.parti : []).slice(0, 8).map(p => ({ nome: str(p && p.nome, 80), ruolo: str(p && p.ruolo, 500) })).filter(p => p.nome),
      esempio: str(r.esempio, 1500),
      errori: (Array.isArray(r.errori) ? r.errori : []).slice(0, 4).map(x => str(x, 400)).filter(Boolean),
      quiz: (Array.isArray(r.quiz) ? r.quiz : []).slice(0, 5).filter(q => q && Array.isArray(q.opzioni) && q.opzioni.length >= 2).map(q => ({ d: str(q.domanda, 400), o: q.opzioni.slice(0, 5).map(o => str(o, 300)), g: Math.max(0, Math.min(q.opzioni.length - 1, +q.giusta || 0)), s: str(q.spiegazione, 800), r: null })),
      corso: ctx && ctx.fonti ? ctx.fonti : [],
      collegati: (Array.isArray(r.collegati) ? r.collegati : []).map(t => byTitle(t)).filter(x => x && x.id !== id).map(x => x.id).slice(0, 5),
      at: new Date().toISOString()
    };
    delete M.data.prog[id];
    M.save();
  } catch (e) {
    console.warn(e);
    ui.err = e && e.code === 'no_sample' ? 'Per generare le schede serve l\'IA: collegala dalle Impostazioni.' : 'Non sono riuscito a preparare la scheda. Riprova tra poco.';
  }
  ui.busy = false; render(); focusScheda();
}
const focusScheda = () => { const s = $(P.px + 'Card'); if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };

function schedaHtml() {
  const c = byId(ui.cur); if (!c) return '';
  const S = M.data.schede[c.id];
  const head = `<div class="mz-head"><div><p class="eyebrow mz-area">${H(c.area)}</p><h2>${H(c.titolo)}</h2></div><button class="x" type="button" data-close aria-label="Chiudi la scheda">✕</button></div>`;
  if (ui.busy) return `<article class="card mz-card" id="${P.px}Card" tabindex="-1">${head}<p class="mut">Preparo la scheda: racconto, elementi chiave, esempio e quiz…</p></article>`;
  if (!S) { const e = ui.err; ui.err = ''; return `<article class="card mz-card" id="${P.px}Card" tabindex="-1">${head}<p>${H(e || c.breve)}</p><div class="row"><button class="btn pri" type="button" data-gen="${c.id}">Riprova</button></div></article>`; }
  const p = S.passi[Math.min(ui.passo, S.passi.length - 1)], n = S.passi.length;
  const ok = S.quiz.filter(q => q.r === q.g).length, done = S.quiz.filter(q => q.r != null).length;
  return `<article class="card mz-card" id="${P.px}Card" tabindex="-1">${head}
    ${S.sintesi ? `<p class="mz-sint">${H(S.sintesi)}</p>` : ''}
    <section class="mz-sec"><h3>${P.h[0]}</h3>
      <div class="sc-steps" role="tablist" aria-label="Passi">${S.passi.map((x, i) => `<button type="button" class="sc-step${i === ui.passo ? ' on' : ''}" data-passo="${i}" role="tab" aria-selected="${i === ui.passo}" aria-label="Passo ${i + 1}: ${H(x.titolo)}">${i + 1}</button>`).join('')}</div>
      <h4>${H(p.titolo)}</h4><p>${H(p.testo)}</p>
      <div class="row">${ui.passo > 0 ? `<button class="btn" type="button" data-passo="${ui.passo - 1}">‹ Indietro</button>` : ''}${ui.passo < n - 1 ? `<button class="btn pri" type="button" data-passo="${ui.passo + 1}">Avanti ›</button>` : ''}</div>
    </section>
    ${S.parti.length ? `<section class="mz-sec"><h3>${P.h[1]}</h3><p class="mut small">Tocca un elemento per vedere che ruolo ha.</p>
      <div class="pills">${S.parti.map((x, i) => `<button class="pill" type="button" data-parte="${i}" aria-pressed="${i === ui.parte}">${H(x.nome)}</button>`).join('')}</div>
      ${ui.parte >= 0 && S.parti[ui.parte] ? `<p class="mz-parte"><b>${H(S.parti[ui.parte].nome)}</b>: ${H(S.parti[ui.parte].ruolo)}</p>` : ''}</section>` : ''}
    <div class="two mz-two">
      ${S.esempio ? `<section class="mz-sec mz-box"><h3>${P.h[2]}</h3><p>${H(S.esempio)}</p></section>` : ''}
      ${S.errori.length ? `<section class="mz-sec mz-box"><h3>Errori comuni</h3><ul>${S.errori.map(x => `<li>${H(x)}</li>`).join('')}</ul></section>` : ''}
    </div>
    ${S.quiz.length ? `<section class="mz-sec"><h3>Mettiti alla prova <span class="mut small">${done ? ok + ' su ' + S.quiz.length : ''}</span></h3>
      ${S.quiz.map((q, i) => `<div class="mz-q"><p><b>${i + 1}. ${H(q.d)}</b></p><div class="sc-opts">${q.o.map((o, j) => `<button class="btn${q.r != null && j === q.g ? ' sc-ok' : ''}${q.r === j && j !== q.g ? ' sc-no' : ''}" type="button" data-qz="${i}:${j}" ${q.r != null ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>${q.r != null && q.s ? `<p class="small">${q.r === q.g ? '✓' : '✗'} ${H(q.s)}</p>` : ''}</div>`).join('')}</section>` : ''}
    ${S.corso && S.corso.length ? `<section class="mz-sec"><h3>Dal tuo materiale del corso</h3><ol class="small">${S.corso.map(f => `<li>${H(f.c)} · ${H(f.s)}${f.p ? ', ' + H(f.p) : ''}</li>`).join('')}</ol></section>` : ''}
    ${S.collegati.length ? `<section class="mz-sec"><h3>Concetti collegati</h3><div class="pills">${S.collegati.map(id => byId(id)).filter(Boolean).map(x => `<button class="pill" type="button" data-c="${x.id}">${H(x.titolo)}</button>`).join('')}</div></section>` : ''}
    <div class="row mz-acts">${window.PIANO && window.PIANO.addCard ? `<button class="btn" type="button" data-fc="${c.id}">${S.fc ? 'Flashcard create' : 'Crea le flashcard'}</button>` : ''}<button class="btn" type="button" data-gen="${c.id}">Rigenera la scheda</button></div>
    <p class="msg" id="${P.px}CMsg" aria-live="polite"></p>
  </article>`;
}

/* ---------- 3. pagina ---------- */
function render() {
  const el = $('v-' + P.view); if (!el) return;
  if (!M.data.aree.length || ui.again) {
    el.innerHTML = `<header class="band top"><div class="wrap"><p class="eyebrow">${H(P.eyebrow)}</p><h1>${H(P.titolo)}</h1>
      <p class="sub">${H(P.sub)}</p></div></header>
      <section class="band"><div class="wrap">${setupHtml(!!M.data.aree.length)}</div></section>`;
    bind(el); return;
  }
  const all = allC(), qn = norm(ui.q);
  const fatti = all.filter(c => { const S = M.data.schede[c.id]; return S && S.quiz.length && S.quiz.every(q => q.r != null); }).length;
  const pronte = all.filter(c => M.data.schede[c.id]).length;
  el.innerHTML = `
  <header class="band top"><div class="wrap mz-hero">
    <div><p class="eyebrow">${H(P.eyebrow)} · ${H((LIV.find(x => x[0] === M.data.livello) || LIV[1])[1].split(':')[0])}</p><h1>${H(M.data.titolo || M.data.ambito)}</h1>
      <p class="sub">${all.length} concetti in ${M.data.aree.length} aree. Apri un concetto: la prima volta l'IA prepara la scheda, poi resta salvata.</p></div>
    <div class="box"><span class="lbl">Avanzamento</span><span class="big">${fatti} / ${all.length}</span><span class="small">${pronte} ${pronte === 1 ? 'scheda pronta' : 'schede pronte'} · ${fatti} con il quiz completato</span>
      <div class="phd-bar" role="img" aria-label="${fatti} concetti su ${all.length}"><i style="width:${all.length ? fatti / all.length * 100 : 0}%"></i></div></div>
  </div></header>
  <section class="band"><div class="wrap">
    <div id="${P.px}Slot">${ui.cur ? schedaHtml() : ''}</div>
    <div class="mz-tools">
      <input id="${P.px}Q" type="search" value="${H(ui.q)}" placeholder="Cerca un concetto" aria-label="Cerca un concetto">
      <button class="btn" type="button" id="${P.px}Rand">Un concetto a caso</button>
      <details class="mz-add"><summary class="btn">Aggiungi un concetto</summary>
        <form id="${P.px}Add" class="mz-addf"><input id="${P.px}At" required placeholder="Titolo del concetto" aria-label="Titolo del concetto"><select id="${P.px}Aa" aria-label="Area">${M.data.aree.map(a => `<option value="${a.id}">${H(a.titolo)}</option>`).join('')}</select><button class="btn pri" type="submit">Aggiungi</button></form>
      </details>
      <button class="btn" type="button" id="${P.px}Again">Cambia campo</button><button class="btn" type="button" id="${P.px}Reset" title="Cancella catalogo e schede e ricomincia da capo">Azzera la pagina</button>
    </div>
    ${M.data.aree.map(a => {
      const cs = a.concetti.filter(c => !qn || norm(c.titolo + ' ' + c.breve).includes(qn));
      if (!cs.length) return '';
      return `<section class="mz-area"><h2>${H(a.titolo)}</h2>${a.descr ? `<p class="mut">${H(a.descr)}</p>` : ''}
        <div class="mz-grid">${cs.map(c => { const S = M.data.schede[c.id], ok = S && S.quiz.length && S.quiz.every(q => q.r != null); return `<button type="button" class="mz-c${ui.cur === c.id ? ' on' : ''}" data-c="${c.id}"><b>${H(c.titolo)}</b><span>${H(c.breve)}</span><small class="mz-st">${ok ? '✓ completato' : S ? 'scheda pronta' : 'da scoprire'}</small></button>`; }).join('')}</div></section>`;
    }).join('') || '<p class="mut">Nessun concetto trovato.</p>'}
  </div></section>`;
  bind(el);
}

function bind(el) {
  const set = $(P.px + 'Set'); if (set) { set.onsubmit = e => { e.preventDefault(); genera(); }; const no = $(P.px + 'No'); if (no) no.onclick = () => { ui.again = false; render(); }; }
  const q = $(P.px + 'Q'); if (q) q.oninput = () => { ui.q = q.value; const pos = q.selectionStart; render(); const n = $(P.px + 'Q'); n.focus(); n.setSelectionRange(pos, pos); };
  const add = $(P.px + 'Add'); if (add) add.onsubmit = e => {
    e.preventDefault(); const t = str($(P.px + 'At').value, 80); if (!t) return;
    const a = M.data.aree.find(x => x.id === $(P.px + 'Aa').value); if (!a) return;
    const c = { id: 'c' + L.uid(), titolo: t, breve: 'Aggiunto da te' }; a.concetti.push(c); M.save(); scheda(c.id);
  };
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === P.px + 'Again') { ui.again = true; render(); window.scrollTo(0, 0); return; }
    if (b.id === P.px + 'Reset') {
      /* due tocchi: il primo chiede conferma, il secondo cancella (confirm() non funziona in tutte le finestre) */
      if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = 'Tocca di nuovo per cancellare tutto'; b.classList.add('danger'); setTimeout(() => { if (document.body.contains(b)) { delete b.dataset.ok; b.textContent = 'Azzera la pagina'; b.classList.remove('danger'); } }, 5000); return; }
      Object.assign(M.data, { titolo: '', ambito: '', livello: '', focus: '', aree: [], schede: {}, prog: {} });
      M.save(); Object.assign(ui, { cur: null, passo: 0, parte: -1, q: '', again: false }); render(); window.scrollTo(0, 0);
      const st = $(P.px + 'Set'); if (st) st.insertAdjacentHTML('afterbegin', '<p class="small mut" role="status">Pagina azzerata: catalogo e schede cancellati. Le flashcard già create restano nel planner.</p>');
      return;
    }
    if (b.id === P.px + 'Rand') { const all = allC(); if (all.length) scheda(all[Math.floor(Math.random() * all.length)].id); return; }
    if (b.dataset.c) { scheda(b.dataset.c); return; }
    if (b.dataset.gen) { scheda(b.dataset.gen, true); return; }
    if (b.hasAttribute('data-close')) { ui.cur = null; render(); return; }
    const S = ui.cur && M.data.schede[ui.cur];
    if (b.dataset.passo != null && S) { ui.passo = +b.dataset.passo; render(); const s = $(P.px + 'Card'); if (s) s.focus({ preventScroll: true }); return; }
    if (b.dataset.parte != null && S) { ui.parte = ui.parte === +b.dataset.parte ? -1 : +b.dataset.parte; render(); return; }
    if (b.dataset.qz && S) { const [i, j] = b.dataset.qz.split(':').map(Number); S.quiz[i].r = j; M.data.prog[ui.cur] = { ok: S.quiz.filter(x => x.r === x.g).length, tot: S.quiz.length }; M.save(); render(); return; }
    if (b.dataset.fc && S && !S.fc) {
      const c = byId(ui.cur), cards = [{ q: `Che cos'è: ${c.titolo}?`, a: S.sintesi || c.breve }].concat(S.quiz.map(x => ({ q: x.d, a: x.o[x.g] + (x.s ? '. ' + x.s : '') })));
      for (const x of cards) window.PIANO.addCard(x.q, x.a, 'mis', null);
      S.fc = true; M.save(); render(); const m = $(P.px + 'CMsg'); if (m) m.textContent = `${cards.length} flashcard create: le ripassi nella sessione di studio.`;
    }
  };
}

L['show_' + P.view] = render;
M.on(() => { if (location.hash === '#' + P.view && !ui.busy) render(); });
if (location.hash === '#' + P.view) render();
}
})();
