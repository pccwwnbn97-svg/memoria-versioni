/* Modalità curioso: la pagina «Scopri». Niente esami e niente scadenze: si impara per il gusto di farlo.
   - La domanda del giorno: una domanda sorprendente, prima si prova a indovinare, poi la spiegazione.
   - Percorsi: scrivi qualsiasi argomento e l'IA prepara 5 tappe, ognuna con una spiegazione breve e una domanda.
   - Tavola a sorpresa: una tavola interattiva a caso dal pacchetto della disciplina.
   - Serie di giorni e diario delle scoperte.
   Dati salvati come il resto dell'app, in lab/scopri. */
(function () {
const L = window.LAB;
if (!L || L.mode !== 'curioso') return;
const H = L.H, $ = id => document.getElementById(id);
const PR = window.NS_PROFILE || {};
/* temi proposti alla prima apertura; se ne possono aggiungere di propri (un hobby, una professione, un'epoca storica…) */
const TEMI = ['il cervello e la mente', 'lo spazio e l\'universo', 'la fisica di tutti i giorni', 'la chimica in cucina', 'il corpo umano e la medicina', 'l\'evoluzione e gli animali', 'le piante e la natura', 'il clima e l\'ambiente', 'la matematica e i giochi', 'la tecnologia e l\'informatica', 'l\'intelligenza artificiale', 'la psicologia e le decisioni', 'la storia della scienza', 'la storia e le civiltà', 'l\'arte e la percezione', 'la musica e il suono', 'le lingue e le parole', 'l\'economia di tutti i giorni', 'la filosofia e le grandi domande', 'lo sport e il movimento'];
/* esempi di percorsi per tema; per i temi scritti a mano se ne costruiscono di generici */
const SUG = { 'il cervello e la mente': 'Perché sogniamo?', 'lo spazio e l\'universo': 'Che cos\'è un buco nero?', 'la fisica di tutti i giorni': 'Perché il ghiaccio galleggia?', 'la chimica in cucina': 'Che cosa succede quando il pane lievita?', 'il corpo umano e la medicina': 'Come fa un vaccino a insegnare qualcosa al corpo?', 'l\'evoluzione e gli animali': 'Come si orientano gli uccelli migratori?', 'le piante e la natura': 'Le piante comunicano tra loro?', 'il clima e l\'ambiente': 'Come funziona l\'effetto serra?', 'la matematica e i giochi': 'Perché il numero π compare ovunque?', 'la tecnologia e l\'informatica': 'Come fa un GPS a sapere dove sei?', 'l\'intelligenza artificiale': 'Come impara una rete neurale?', 'la psicologia e le decisioni': 'Perché ci fidiamo delle prime impressioni?', 'la storia della scienza': 'Come si è scoperto che la Terra gira intorno al Sole?', 'la storia e le civiltà': 'Come costruivano i Romani le strade?', 'l\'arte e la percezione': 'Perché alcune illusioni ottiche ci ingannano?', 'la musica e il suono': 'Perché alcuni accordi suonano tristi?', 'le lingue e le parole': 'Come nasce una lingua nuova?', 'l\'economia di tutti i giorni': 'Perché i prezzi salgono?', 'la filosofia e le grandi domande': 'Che cos\'è il tempo?', 'lo sport e il movimento': 'Perché i muscoli si stancano?' };
const sugFor = t => SUG[t] || `Le idee chiave di: ${t}`;
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const itD = s => new Date(s + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
const S = L.store('lab/scopri', () => ({ giorni: {}, oggi: null, percorsi: {}, diario: {}, interessi: [], ambito: '', scelti: false }));
const ambito = () => String(S.data.ambito || PR.ambito || '').trim();
const chiDice = () => ambito() ? ` La persona studia o lavora in: «${ambito()}»: quando è naturale, collega la spiegazione a quello che conosce già, senza forzare.` : '';
/* la prima volta si scelgono gli interessi; se la configurazione guidata li ha già, si parte subito */
const daScegliere = () => !S.data.scelti && !(Array.isArray(PR.interessi) && PR.interessi.length);
/* temi: scelti in questa pagina, altrimenti quelli della configurazione guidata */
const INTx = () => (Array.isArray(S.data.interessi) && S.data.interessi.length ? S.data.interessi : Array.isArray(PR.interessi) && PR.interessi.length ? PR.interessi : ['il cervello', 'l\'universo', 'la fisica di tutti i giorni']);

/* domande pronte, usate senza IA o se l'IA non risponde: tutte verificabili */
const PRONTE = [
  { d: 'Quanti neuroni ha, più o meno, il cervello umano?', o: ['8,6 milioni', '86 miliardi', '860 miliardi'], g: 1, s: 'Circa 86 miliardi, contati nel 2009 sciogliendo i cervelli e contando i nuclei (metodo del frazionatore isotropico). Il vecchio «100 miliardi» era una stima a occhio.', a: 'il cervello e la mente' },
  { d: 'Se la Terra fosse senza aria, di che colore sarebbe il cielo di giorno?', o: ['Blu', 'Bianco', 'Nero'], g: 2, s: 'Nero, come sulla Luna. Il cielo è blu perché l\'aria diffonde la luce blu più di quella rossa (diffusione di Rayleigh): senza aria non c\'è nulla che diffonda.', a: 'la fisica di tutti i giorni' },
  { d: 'Quanto ci mette la luce del Sole ad arrivare sulla Terra?', o: ['8 secondi', '8 minuti', '8 ore'], g: 1, s: 'Circa 8 minuti e 20 secondi: 150 milioni di km a 300.000 km al secondo. Il Sole che vedi è quello di 8 minuti fa.', a: 'lo spazio e l\'universo' },
  { d: 'Qual è la parte del corpo che consuma più energia rispetto al suo peso?', o: ['Il cuore', 'Il cervello', 'I muscoli delle gambe'], g: 1, s: 'Il cervello: è il 2% del peso ma usa circa il 20% dell\'energia a riposo, soprattutto per pompare ioni e tenere pronti i neuroni.', a: 'il cervello e la mente' },
  { d: 'Un pendolo lungo il doppio oscilla…', o: ['il doppio più lento', 'circa 1,4 volte più lento', 'alla stessa velocità'], g: 1, s: 'Il periodo cresce come la radice della lunghezza: √2 ≈ 1,41. E non dipende dalla massa: lo notò Galileo guardando un lampadario.', a: 'la fisica di tutti i giorni' },
  { d: 'Le stelle che vedi di notte esistono ancora tutte?', o: ['Sì, tutte', 'Quasi certamente sì', 'Non si può sapere per ognuna'], g: 1, s: 'Quasi tutte sì: quelle visibili a occhio nudo sono vicine (per lo più entro poche migliaia di anni luce) e le stelle vivono milioni o miliardi di anni. È raro vederne una già morta.', a: 'lo spazio e l\'universo' },
  { d: 'Perché ricordiamo meglio dopo aver dormito?', o: ['Il sonno «ripassa» i ricordi', 'Il cervello si raffredda', 'Non è vero'], g: 0, s: 'Durante il sonno profondo l\'ippocampo riattiva le sequenze vissute di giorno e le «trasferisce» alla corteccia: è il consolidamento. Dormire dopo aver studiato aiuta davvero.', a: 'il cervello e la mente' },
  { d: 'Sulla Luna lasci cadere insieme un martello e una piuma. Quale tocca terra per primo?', o: ['Arrivano insieme', 'La piuma', 'Il martello'], g: 0, s: 'Nel vuoto cadono insieme: lo mostrò l\'astronauta David Scott sulla Luna nel 1971 (Apollo 15). Sulla Terra la piuma rallenta solo per l\'aria.', a: 'la fisica di tutti i giorni' }
];

function streak() {
  let n = 0; const d = new Date();
  for (;;) { if (!S.data.giorni[ymd(d)]) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
const mark = () => { if (!S.data.giorni[today()]) { S.data.giorni[today()] = 1; S.save(); } };

function benvenuto(el) {
  const sel = new Set(S.data.interessi || []);
  const extra = [...sel].filter(t => !TEMI.includes(t));
  el.innerHTML = `
  <header class="band top"><div class="wrap"><p class="eyebrow">Benvenuto in Scopri</p><h1>Che cosa ti piace?</h1>
    <p class="sub">Scegli i temi che ti incuriosiscono: la domanda del giorno e i percorsi partiranno da lì. Li cambi quando vuoi.</p></div></header>
  <section class="band"><div class="wrap">
    <form class="card sc-welcome" id="scW">
      <h2>I tuoi interessi</h2>
      <div class="sc-grid">${TEMI.concat(extra).map(t => `<button class="pill sc-t" type="button" data-wt="${H(t)}" aria-pressed="${sel.has(t)}">${H(t)}</button>`).join('')}</div>
      <label for="scWx">Altro che ti appassiona (separa con una virgola)</label>
      <input id="scWx" placeholder="Es. vulcani, fotografia, diritto romano, Formula 1">
      <label for="scWa">Che cosa studi o che lavoro fai? (facoltativo)</label>
      <input id="scWa" value="${H(S.data.ambito || PR.ambito || '')}" placeholder="Es. Giurisprudenza, infermiere, liceo scientifico, architetta, in pensione">
      <p class="mut small">Serve all'IA per spiegare partendo da quello che sai già.</p>
      <p class="msg" id="scWm" aria-live="polite"></p>
      <div class="row"><button class="btn pri" type="submit">Inizia a scoprire</button></div>
    </form>
  </div></section>`;
  el.onclick = e => { const b = e.target.closest('[data-wt]'); if (!b) return; const t = b.dataset.wt; if (sel.has(t)) sel.delete(t); else sel.add(t); b.setAttribute('aria-pressed', String(sel.has(t))); };
  $('scW').onsubmit = e => {
    e.preventDefault();
    $('scWx').value.split(',').map(x => x.trim().slice(0, 60)).filter(Boolean).forEach(x => sel.add(x));
    if (!sel.size) { $('scWm').textContent = 'Scegli almeno un interesse, o scrivine uno tuo.'; return; }
    S.data.interessi = [...sel].slice(0, 24); S.data.ambito = $('scWa').value.trim().slice(0, 120); S.data.scelti = true; S.data.oggi = null;
    S.save(); render(); window.scrollTo(0, 0);
  };
}

function render() {
  const el = $('v-scopri'); if (!el) return;
  if (daScegliere()) { benvenuto(el); return; }
  const st = streak(), T = window.MECT, nT = T ? T.LIST.length : 0;
  const q = S.data.oggi && S.data.oggi.data === today() ? S.data.oggi : null;
  const ps = Object.entries(S.data.percorsi).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
  el.innerHTML = `
  <header class="band top"><div class="wrap sc-hero">
    <div><p class="eyebrow">${itD(today())}</p><h1>Che cosa scopri oggi?</h1>
      <p class="sub">Domande che sorprendono, percorsi su qualsiasi argomento e ${nT ? 'tavole da esplorare' : 'un diario delle scoperte'}. Niente esami, niente voti.</p></div>
    <div class="box sc-streak"><span class="lbl">Giorni di fila</span><span class="big">${st}</span><span class="small">${st ? 'Continua così: una scoperta al giorno.' : 'Rispondi alla domanda del giorno per iniziare.'}</span></div>
  </div></header>
  <section class="band"><div class="wrap two sc-two">
    <div class="card sc-q" id="scQ">${q ? qHtml(q) : `<h2>La domanda del giorno</h2><p class="mut">Una domanda su ${H(INTx().join(', '))}. Prima prova a indovinare.</p><div class="row"><button class="btn pri" type="button" id="scNew">Fammi la domanda</button></div>`}<p class="msg" id="scMsg" aria-live="polite"></p></div>
    <div class="card"><h2>Tavola a sorpresa</h2>
      ${nT ? `<p class="mut">Una delle ${nT} tavole interattive, scelta a caso: tocca le parti, segui il racconto, fai il quiz.</p><div class="row"><button class="btn" type="button" id="scTav">Aprine una a caso</button></div>` : '<p class="mut">Le tavole arrivano con i pacchetti di disciplina (Neuroscienze, Fisica): scegline uno nelle Impostazioni.</p>'}
      <h3 style="margin-top:18px">Diario delle scoperte</h3>
      <ul class="list">${Object.entries(S.data.diario).sort((a, b) => b[1].data.localeCompare(a[1].data)).slice(0, 6).map(([k, x]) => `<li><span>${H(x.t)}<br><small class="mut">${itD(x.data)}</small></span><button class="x" type="button" data-deld="${k}" aria-label="Elimina">✕</button></li>`).join('') || '<li class="mut">Ancora vuoto: salva una risposta che ti ha colpito.</li>'}</ul>
    </div>
  </div></section>
  <section class="band soft"><div class="wrap">
    <h2>Percorsi</h2>
    <p class="mut lead">Scrivi una curiosità qualsiasi e l'IA prepara un percorso di 5 tappe: ogni tappa ha una spiegazione breve e una domanda per vedere se hai capito.</p>
    <form class="sbar light" id="scPf"><input id="scPq" required placeholder="Es. perché sogniamo? come funziona un buco nero? perché il ghiaccio galleggia?" aria-label="Argomento del percorso"><button class="btn pri" type="submit">Crea il percorso</button></form>
    <div class="pills" style="margin-top:10px">${[...new Set(INTx().map(sugFor).concat(['Perché sogniamo?', 'Che cos\'è il tempo?', 'Perché le stelle brillano?']))].slice(0, 6).map(t => `<button class="pill" type="button" data-sug="${H(t)}">${H(t)}</button>`).join('')}</div>
    <p class="msg" id="scPm" aria-live="polite"></p>
    <details class="sc-temi"><summary>I tuoi interessi${ambito() ? ' · ' + H(ambito()) : ''}</summary><p class="mut small">La domanda del giorno e i percorsi proposti partono da questi.</p><div class="pills">${TEMI.concat(INTx().filter(t => !TEMI.includes(t))).map(t => `<button class="pill" type="button" data-tema="${H(t)}" aria-pressed="${INTx().includes(t)}">${H(t)}</button>`).join('')}</div><div class="row"><button class="btn" type="button" id="scRedo">Rifai la scelta da capo</button></div></details>
    <div id="scP">${ps.length ? ps.map(([k, p]) => pHtml(k, p)).join('') : ''}</div>
  </div></section>`;
  bind(el);
}

function qHtml(q) {
  const ans = q.r != null;
  return `<h2>La domanda del giorno</h2><p class="sc-dom">${H(q.d)}</p>
    <div class="sc-opts">${q.o.map((o, i) => `<button class="btn${ans && i === q.g ? ' sc-ok' : ''}${ans && i === q.r && i !== q.g ? ' sc-no' : ''}" type="button" data-opt="${i}" ${ans ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>
    ${ans ? `<p class="sc-res">${q.r === q.g ? '✓ Giusto!' : '✗ Non proprio.'}</p><p>${H(q.s)}</p><div class="row"><button class="btn" type="button" id="scSave">Salva nel diario</button><button class="btn" type="button" id="scMore">Approfondisci con un percorso</button></div>` : ''}`;
}
function pHtml(k, p) {
  const n = p.tappe.length, ok = p.tappe.filter(t => t.r != null).length, i = Math.min(p.cur || 0, n - 1), t = p.tappe[i];
  return `<article class="card sc-path" data-pk="${k}"><div class="hrow"><h3>${H(p.titolo)}</h3><span class="small mut">${ok} di ${n} tappe</span></div>
    <div class="sc-steps">${p.tappe.map((x, j) => `<button type="button" class="sc-step${j === i ? ' on' : ''}${x.r != null ? (x.r === x.g ? ' ok' : ' no') : ''}" data-step="${k}:${j}" aria-label="Tappa ${j + 1}">${j + 1}</button>`).join('')}</div>
    <h4>${H(t.titolo)}</h4><p>${H(t.testo)}</p>${t.curiosita ? `<p class="small mut">Lo sapevi? ${H(t.curiosita)}</p>` : ''}
    <p><b>${H(t.domanda)}</b></p><div class="sc-opts">${t.opzioni.map((o, j) => `<button class="btn${t.r != null && j === t.g ? ' sc-ok' : ''}${t.r === j && j !== t.g ? ' sc-no' : ''}" type="button" data-popt="${k}:${i}:${j}" ${t.r != null ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>
    <div class="row">${t.r != null && i < n - 1 ? `<button class="btn pri" type="button" data-step="${k}:${i + 1}">Tappa ${i + 2} ›</button>` : ''}${ok === n ? '<span class="sc-res">Percorso completato.</span>' : ''}<button class="x" type="button" data-delp="${k}" aria-label="Elimina il percorso">✕</button></div>
  </article>`;
}

async function nuovaDomanda() {
  const msg = $('scMsg');
  const fall = () => { const used = new Set(Object.values(S.data.diario).map(x => x.d)), mine = PRONTE.filter(x => INTx().includes(x.a)); let pool = (mine.length ? mine : PRONTE).filter(x => !used.has(x.d)); if (!pool.length) pool = mine.length ? mine : PRONTE; const x = (pool.length ? pool : PRONTE)[new Date().getDate() % (pool.length || PRONTE.length)]; return Object.assign({}, x); };
  let q = null;
  try {
    msg.textContent = 'Cerco una domanda che ti sorprenda…';
    const r = await L.askJson(`Data: ${today()} · variante ${L.uid()}. Scrivi UNA domanda di curiosità, in italiano, su uno di questi temi (scegline uno a caso): ${INTx().join(', ')}.${chiDice()} Deve avere una risposta sorprendente ma vera e verificabile, con 3 opzioni di cui una sola giusta. Niente dati incerti o miti.
Rispondi solo con JSON: {"domanda":"…","opzioni":["…","…","…"],"giusta":0,"spiegazione":"3-4 frasi: perché è così, con il nome della scoperta o dell'esperimento se c'è"}`);
    if (r && typeof r.domanda === 'string' && Array.isArray(r.opzioni) && r.opzioni.length === 3 && [0, 1, 2].includes(+r.giusta)) q = { d: r.domanda, o: r.opzioni.map(String), g: +r.giusta, s: String(r.spiegazione || '') };
  } catch (e) { console.warn(e); }
  if (!q) q = fall();
  msg.textContent = '';
  S.data.oggi = Object.assign(q, { data: today(), r: null }); S.save(); render();
}

async function nuovoPercorso(tema) {
  const msg = $('scPm');
  await L.busy(document.querySelector('#scPf button'), msg, async () => {
    msg.textContent = 'Preparo le 5 tappe…';
    const r = await L.askJson(`Prepara un percorso di scoperta in 5 tappe, in italiano, per una persona curiosa, sul tema: «${tema}».${chiDice()} Si parte dall'esperienza di tutti i giorni e si arriva alla spiegazione scientifica. Solo fatti verificabili.
Rispondi solo con JSON: {"titolo":"…","tappe":[{"titolo":"…","testo":"4-6 frasi chiare","curiosita":"1 frase sorprendente","domanda":"…","opzioni":["…","…","…"],"giusta":0}]}`);
    if (!r || !Array.isArray(r.tappe) || !r.tappe.length) throw { code: 'invalid_json' };
    const tappe = r.tappe.slice(0, 5).filter(t => t && Array.isArray(t.opzioni) && t.opzioni.length >= 2).map(t => ({ titolo: String(t.titolo || ''), testo: String(t.testo || ''), curiosita: String(t.curiosita || ''), domanda: String(t.domanda || ''), opzioni: t.opzioni.slice(0, 4).map(String), g: Math.max(0, Math.min(t.opzioni.length - 1, +t.giusta || 0)), r: null }));
    if (!tappe.length) throw { code: 'invalid_json' };
    S.data.percorsi[L.uid()] = { titolo: String(r.titolo || tema), tema, tappe, cur: 0, at: new Date().toISOString() };
    S.save(); msg.textContent = ''; render();
  });
}

function bind(el) {
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'scNew') { nuovaDomanda(); return; }
    if (b.id === 'scRedo') { S.data.scelti = false; S.save(); render(); window.scrollTo(0, 0); return; }
    if (b.id === 'scTav') { const T = window.MECT; if (T && T.LIST.length && L.openTav) L.openTav(T.LIST[Math.floor(Math.random() * T.LIST.length)]); mark(); return; }
    if (b.dataset.opt != null) { S.data.oggi.r = +b.dataset.opt; mark(); S.save(); render(); return; }
    if (b.id === 'scSave') { const q = S.data.oggi; S.data.diario[L.uid()] = { t: q.d + ' → ' + q.o[q.g], d: q.d, data: today() }; S.save(); render(); return; }
    if (b.id === 'scMore') { $('scPq').value = S.data.oggi.d; nuovoPercorso(S.data.oggi.d); return; }
    if (b.dataset.tema) { const set = new Set(INTx()); if (set.has(b.dataset.tema)) set.delete(b.dataset.tema); else set.add(b.dataset.tema); if (!set.size) return; S.data.interessi = [...set]; S.save(); render(); el.querySelector('.sc-temi').open = true; return; }
    if (b.dataset.sug) { $('scPq').value = b.dataset.sug; nuovoPercorso(b.dataset.sug); return; }
    if (b.dataset.step) { const [k, j] = b.dataset.step.split(':'); S.data.percorsi[k].cur = +j; S.save(); render(); return; }
    if (b.dataset.popt) { const [k, i, j] = b.dataset.popt.split(':'); const t = S.data.percorsi[k].tappe[+i]; t.r = +j; mark(); S.save(); render(); return; }
    if (b.dataset.delp) { delete S.data.percorsi[b.dataset.delp]; S.save(); render(); return; }
    if (b.dataset.deld) { delete S.data.diario[b.dataset.deld]; S.save(); render(); }
  };
  $('scPf').onsubmit = e => { e.preventDefault(); const t = $('scPq').value.trim(); if (t) nuovoPercorso(t); };
}

/* la Home invita a scoprire, non a pianificare */
function home() {
  if (daScegliere()) { const t = $('hToday'); if (t) t.textContent = 'Scegli i tuoi interessi: da lì partono la domanda del giorno e i percorsi.'; const n = $('hNext'); if (n) n.innerHTML = '<span class="lbl">Scopri</span><span class="big">Che cosa ti piace?</span><a class="btn" href="#scopri">Scegli gli interessi</a>'; return; }
  const ht = $('hToday'); if (ht) ht.textContent = streak() ? `Sei a ${streak()} ${streak() === 1 ? 'giorno' : 'giorni'} di fila. Oggi c'è una nuova domanda che ti aspetta.` : 'Oggi c\'è una domanda che ti aspetta: prova a indovinare.';
  const hn = $('hNext'); if (hn) hn.innerHTML = `<span class="lbl">Giorni di fila</span><span class="big">${streak()}</span><a class="btn" href="#scopri">Vai a Scopri</a>`;
  const a = document.querySelector('#v-home a.btn.pri[href="#piano"]'); if (a) { a.href = '#scopri'; a.textContent = 'Scopri qualcosa'; }
}
const sh = L.show_home;
L.show_home = () => { if (sh) sh(); home(); };
L.show_scopri = render;
S.on(() => { if (location.hash === '#scopri') render(); });
if (location.hash === '#scopri') render();
if (!location.hash || location.hash === '#home') home();
})();
