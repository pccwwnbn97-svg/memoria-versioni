/* La sezione «Video»: brevi video-lezioni verticali, in capitoli, da guardare e ascoltare.
   Stile da video-protocollo scientifico: capitoli numerati, figura al centro, didascalia in basso,
   voce narrante, riassunto e verifica alla fine. Ogni video è materiale da studio, non intrattenimento.
   Da dove vengono:
   - le tavole del pacchetto (window.MECT): la figura animata, un capitolo per ogni passo del racconto;
   - «Crea un video»: l'IA scrive il copione sul tuo materiale del corso (con le fonti) o su un argomento qualsiasi,
     e se trova una tavola adatta la usa come figura.
   Dati salvati come il resto dell'app, in lab/reel. */
(function () {
const L = window.LAB;
if (!L) return;
const H = L.H, $ = id => document.getElementById(id);
const PI = window.PIANO || null;
const R = L.store('lab/reel', () => ({ miei: {}, salvati: {}, visti: {}, voce: true, vel: 1 }));
let tts = null;
(window.claude && window.claude.use ? Promise.resolve(window.claude.use('tts')).catch(() => null) : Promise.resolve(null)).then(t => { tts = t; });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const words = s => String(s || '').split(/\s+/).filter(Boolean).length;
const firstSentence = s => (String(s || '').match(/^.*?[.!?](\s|$)/) || [String(s || '')])[0].trim();
const T = () => window.MECT || null;

/* ---------- i video ---------- */
function tavReels() {
  const M = T(); if (!M) return [];
  const only = window.PACCHETTO && Array.isArray(window.PACCHETTO.videoTavole) ? window.PACCHETTO.videoTavole : null;
  const ids = only ? only.filter(id => M.LIST.includes(id)) : M.LIST;
  return ids.filter(id => M.F[id] && (M.F[id].passi || []).length).map(id => {
    const f = M.F[id], ps = f.passi;
    return {
      id: 't:' + id, tipo: 'tav', tav: id, titolo: f.titolo, fonte: f.gruppo || 'Tavola',
      scene: [{ cap: 'Introduzione', testo: f.didascalia || f.titolo, step: -1 }]
        .concat(ps.map((p, i) => ({ cap: `Passo ${i + 1}`, testo: p.testo, step: i })))
        .concat([{ fine: true, cap: 'Riassunto', punti: ps.slice(0, 6).map(p => firstSentence(p.testo)) }])
    };
  });
}
const mieiReels = () => Object.entries(R.data.miei).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).map(([k, v]) => Object.assign({ id: 'm:' + k, key: k, tipo: 'mio' }, v));
let FEED = [], tab = 'tutti', cur = 0, scene = 0, playing = false, tok = 0, figFor = '';
function build() {
  const t = tavReels(), m = mieiReels();
  const all = m.concat(t);
  FEED = tab === 'miei' ? m : tab === 'tavole' ? t : tab === 'salvati' ? all.filter(r => R.data.salvati[r.id]) : m.concat(t);
  if (cur >= FEED.length) cur = 0;
}

/* ---------- riproduzione ---------- */
const reel = () => FEED[cur];
const durOf = s => Math.max(3800, Math.min(26000, words(s.testo) * 400 + 1200)) / (R.data.vel || 1);
async function speak(text) {
  if (!tts || !R.data.voce) return;
  try { await tts.speak(text, { language: 'it' }); } catch (e) { /* voce non disponibile: si va avanti col tempo */ }
}
function stopVoice() { try { if (tts) tts.stop(); } catch (e) { /* ok */ } }

async function play() {
  const r = reel(); if (!r) return;
  const my = ++tok; playing = true; paint();
  while (my === tok && playing) {
    const s = r.scene[scene]; if (!s) break;
    if (s.fine) { playing = false; R.data.visti[r.id] = today(); R.save(); paint(); break; }
    const d = durOf(s);
    await Promise.all([speak(s.testo), sleep(d * 0.92)]);
    if (my !== tok || !playing) return;
    scene++; paint();
  }
}
function pause() { playing = false; tok++; stopVoice(); paint(); }
function goScene(i) { const r = reel(); if (!r) return; stopVoice(); tok++; scene = Math.max(0, Math.min(r.scene.length - 1, i)); if (playing) play(); else paint(); }
function goReel(i) {
  if (!FEED.length) return;
  stopVoice(); tok++; cur = (i + FEED.length) % FEED.length; scene = 0; figFor = '';
  if (playing) play(); else paint();
}

/* la figura della tavola resta montata per tutto il video: si porta al passo giusto premendo i suoi stessi comandi */
function stepFig(box, r, s) {
  const M = T(); if (!M || !r.tav || !M.F[r.tav]) { box.hidden = true; return; }
  box.hidden = false;
  if (figFor !== r.id || !box.querySelector('.tav')) { M.render(box, r.tav, {}); figFor = r.id; box.dataset.step = '-1'; }
  const want = s && s.step != null ? s.step : -1, have = +box.dataset.step;
  if (want === have) return;
  const root = box.querySelector('.tav'); if (!root) return;
  const sv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function () {};
  try {
    const click = a => { const b = root.querySelector(`[data-a="${a}"]`); if (b) b.click(); };
    if (want < 0) { if (have >= 0) { const st = root.querySelector('.tavstep'); if (st && !st.hidden) { for (let i = have; i < (M.F[r.tav].passi || []).length; i++) click('next'); } } }
    else { click('story'); for (let i = 0; i < want; i++) click('next'); }
  } finally { Element.prototype.scrollIntoView = sv; }
  box.dataset.step = String(want);
}

/* ---------- disegno ---------- */
function uiHtml() {
  const r = reel();
  if (!r) return `<div class="rl-empty"><p>${tab === 'salvati' ? 'Nessun video salvato: tocca ♥ su un video per ritrovarlo qui.' : tab === 'miei' ? 'Non hai ancora creato video: usa «Crea un video» qui accanto.' : 'Nessun video: crea il primo con «Crea un video».'}</p></div>`;
  const s = r.scene[scene] || r.scene[0], n = r.scene.length;
  const bars = r.scene.map((x, i) => `<i class="${i < scene ? 'ok' : i === scene ? 'on' : ''}"><b style="${i === scene && playing && !x.fine ? `animation-duration:${durOf(x)}ms` : ''}"></b></i>`).join('');
  const hasFig = !!(r.tav && T() && T().F[r.tav]);
  const chips = (s.chiavi || []).slice(0, 4).map(c => `<span>${H(c)}</span>`).join('');
  const capNum = s.fine ? '' : `<span class="rl-num">${String(scene + 1).padStart(2, '0')}</span>`;
  let body;
  if (s.fine) {
    const quiz = (r.quiz || []).map((q, i) => `<div class="rl-q"><p><b>${H(q.d)}</b></p><div class="rl-opts">${q.o.map((o, j) => `<button type="button" class="${q.r != null && j === q.g ? 'ok' : q.r === j ? 'no' : ''}" data-rq="${i}:${j}" ${q.r != null ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>${q.r != null && q.s ? `<p class="rl-sp">${H(q.s)}</p>` : ''}</div>`).join('');
    body = `<div class="rl-end"><p class="rl-chap">Riassunto</p><h3>${H(r.titolo)}</h3>
      <ol>${(r.riassunto || s.punti || []).map(p => `<li>${H(p)}</li>`).join('')}</ol>
      ${quiz ? `<p class="rl-chap">Verifica</p>${quiz}` : ''}
      ${(r.fonti || []).length ? `<p class="rl-chap">Fonti dal tuo materiale</p><ul class="rl-src">${r.fonti.map((f, i) => `<li>[${i + 1}] ${H(f)}</li>`).join('')}</ul>` : ''}
      <div class="rl-acts">${r.tav ? `<button type="button" class="rl-b" data-ra="tav">Apri la tavola interattiva</button>` : ''}${(r.fc || []).length && PI && PI.addCard ? `<button type="button" class="rl-b" data-ra="fc" ${r.fcFatte ? 'disabled' : ''}>${r.fcFatte ? 'Flashcard create' : `Crea ${r.fc.length} flashcard`}</button>` : ''}<button type="button" class="rl-b" data-ra="again">Rivedi</button><button type="button" class="rl-b pri" data-ra="next">Prossimo video ›</button></div></div>`;
  } else {
    body = `${hasFig ? '' : `<div class="rl-kin" aria-hidden="true"><span class="rl-big">${H((s.chiavi && s.chiavi[0]) || r.titolo)}</span></div>`}
      <div class="rl-low"><p class="rl-chap">${capNum}${H(s.cap || '')}</p><p class="rl-txt${words(s.testo) > 55 ? ' long' : ''}">${(() => { const ws = String(s.testo || '').split(/\s+/).filter(Boolean), per = Math.min(420, (durOf(s) * 0.8) / Math.max(1, ws.length)); return ws.map((w, i) => `<span style="animation-delay:${Math.round(i * per)}ms">${H(w)} </span>`).join(''); })()}</p>${chips ? `<div class="rl-chips">${chips}</div>` : ''}${(s.fonte || []).length ? `<p class="rl-cite">Fonte: ${s.fonte.map(x => '[' + H(x) + ']').join(' ')}</p>` : ''}</div>`;
  }
  return `
    <div class="rl-bars">${bars}</div>
    <div class="rl-head"><span class="rl-kind">${r.tipo === 'tav' ? 'Tavola' : 'Video-lezione'} · ${H(r.fonte || '')}</span><span>${cur + 1}/${FEED.length}</span></div>
    <h2 class="rl-title">${H(r.titolo)}</h2>
    ${body}
    ${s.fine ? '' : `<button type="button" class="rl-zone l" data-ra="prev" aria-label="Capitolo precedente"></button><button type="button" class="rl-zone r" data-ra="fwd" aria-label="Capitolo successivo"></button>`}
    <div class="rl-side">
      <button type="button" data-ra="like" aria-pressed="${!!R.data.salvati[r.id]}" aria-label="Salva">${R.data.salvati[r.id] ? '♥' : '♡'}</button>
      <button type="button" data-ra="voce" aria-pressed="${!!R.data.voce}" aria-label="Voce narrante">${R.data.voce ? '🔊' : '🔇'}</button>
      <button type="button" data-ra="vel" aria-label="Velocità">${R.data.vel || 1}×</button>
      <button type="button" data-ra="up" aria-label="Video precedente">▲</button>
      <button type="button" data-ra="down" aria-label="Video successivo">▼</button>
    </div>
    ${!playing && !s.fine ? `<button type="button" class="rl-play" data-ra="play" aria-label="Riproduci"><span>▶</span><small>${scene ? 'Riprendi' : 'Guarda'} · ${n - 1} capitoli</small></button>` : ''}`;
}

function indexHtml() {
  const t = tavReels(), m = mieiReels();
  const item = r => `<li><button type="button" data-open="${H(r.id)}" class="${reel() && reel().id === r.id ? 'on' : ''}"><b>${H(r.titolo)}</b><small>${r.scene.length - 1} capitoli${R.data.visti[r.id] ? ' · ✓ visto' : ''}${R.data.salvati[r.id] ? ' · ♥' : ''}</small></button></li>`;
  const groups = {}; for (const r of t) (groups[r.fonte] = groups[r.fonte] || []).push(r);
  return `${m.length ? `<h3>I miei video</h3><ul class="rl-list">${m.map(item).join('')}</ul>` : ''}
    ${Object.entries(groups).map(([g, rs]) => `<details class="rl-grp"><summary>${H(g)} <span class="mut">${rs.length}</span></summary><ul class="rl-list">${rs.map(item).join('')}</ul></details>`).join('')}`;
}

function createHtml() {
  const E = (PI && PI.E) || {};
  const exs = Object.entries(E).filter(([k]) => !L.hasC || L.hasC(k));
  const x = PI && PI.P && PI.P.days && PI.P.days[PI.today ? PI.today() : today()];
  let oggi = ''; try { oggi = x && PI.topic ? PI.topic(x).t : ''; } catch (e) { oggi = ''; }
  return `<form class="card rl-create" id="rlNew"><h3>Crea un video</h3>
    <p class="mut small">L'IA scrive il copione di una video-lezione in capitoli: introduzione, meccanismo passo per passo, esempio, errori da evitare, riassunto, verifica e flashcard.</p>
    <label for="rlQ">Argomento</label><input id="rlQ" required value="${H(oggi)}" placeholder="Es. potenziale d'azione, contratto preliminare, effetto Doppler">
    <label for="rlEx">Da dove</label><select id="rlEx"><option value="">Conoscenze generali</option>${exs.map(([k, e]) => `<option value="${H(k)}" ${x && x.id === k ? 'selected' : ''}>Il mio materiale: ${H(e.n || k)}</option>`).join('')}</select>
    <label for="rlLen">Durata</label><select id="rlLen"><option value="5">Breve: 5 capitoli, circa 2 minuti</option><option value="8">Lezione: 8 capitoli, circa 4 minuti</option></select>
    <p class="msg" id="rlMsg" aria-live="polite"></p>
    <div class="row"><button class="btn pri" type="submit">Crea il video</button></div></form>`;
}

function render() {
  const el = $('v-reel'); if (!el) return;
  build();
  el.innerHTML = `<header class="band top"><div class="wrap"><p class="eyebrow"><a href="#studio">Sessione di studio</a> › Video</p><h1>Video-lezioni</h1>
    <p class="sub">Brevi lezioni verticali in capitoli, con voce narrante: dalle tavole e dal tuo materiale. Scorri su e giù per cambiare video, a destra e a sinistra per i capitoli.</p></div></header>
    <section class="band"><div class="wrap rl-wrap">
      <div class="rl-col">
        <div class="pills rl-tabs" role="tablist">${[['tutti', 'Per te'], ['tavole', 'Tavole'], ['miei', 'I miei video'], ['salvati', 'Salvati']].map(([k, t]) => `<button class="pill" type="button" role="tab" data-tab="${k}" aria-selected="${tab === k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</div>
        <div class="rl-stage" id="rlStage" tabindex="0"><div class="rl-fig" id="rlFig" hidden></div><div class="rl-ui" id="rlUi"></div></div>
      </div>
      <aside class="rl-aside">${createHtml()}<div class="card rl-idx"><h3>Indice dei video</h3><div id="rlIdx">${indexHtml()}</div></div></aside>
    </div></section>`;
  bind(el); paint();
}
function paint() {
  window.NS_VIDEO_ATTIVO = playing;   // per le notifiche: niente flashcard mentre un video va

  const st = $('rlStage'), ui = $('rlUi'); if (!st || !ui) return;
  const r = reel(), sc = r && (r.scene[scene] || r.scene[0]);
  const hasFig = !!(r && r.tav && T() && T().F[r.tav]);
  st.className = 'rl-stage' + (playing ? ' play' : '') + (hasFig && sc && !sc.fine ? ' fig' : '') + (sc && sc.fine ? ' end' : '') + (r ? '' : ' empty');
  st.setAttribute('aria-label', r ? `Video: ${r.titolo}. Frecce destra e sinistra per i capitoli, su e giù per i video, spazio per pausa.` : 'Nessun video');
  ui.innerHTML = uiHtml();
  const box = $('rlFig');
  if (!hasFig) { box.hidden = true; if (figFor) { box.innerHTML = ''; figFor = ''; } }
  else box.hidden = !!(sc && sc.fine);
  fig();
  const idx = $('rlIdx'); if (idx) idx.innerHTML = indexHtml();
}
function fig() { const r = reel(), box = $('rlFig'); if (!r || !box) return; const s = r.scene[scene]; if (s && s.fine) return; stepFig(box, r, s); }

/* ---------- comandi ---------- */
function bind(el) {
  el.onclick = e => {
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; cur = 0; scene = 0; pause(); figFor = ''; render(); return; }
    const op = e.target.closest('[data-open]'); if (op) { const i = FEED.findIndex(r => r.id === op.dataset.open); if (i < 0) { tab = 'tutti'; build(); } const j = FEED.findIndex(r => r.id === op.dataset.open); if (j >= 0) { playing = false; goReel(j); const st = $('rlStage'); if (st) st.scrollIntoView({ behavior: 'smooth', block: 'center' }); } return; }
    const q = e.target.closest('[data-rq]');
    if (q) { const r = reel(), [i, j] = q.dataset.rq.split(':').map(Number); if (r && r.key && R.data.miei[r.key]) { R.data.miei[r.key].quiz[i].r = j; R.save(); build(); paint(); } return; }
    const b = e.target.closest('[data-ra]'); if (!b) return;
    const a = b.dataset.ra, r = reel();
    if (a === 'play') { if (r && scene >= r.scene.length - 1) scene = 0; play(); }
    else if (a === 'prev') goScene(scene - 1);
    else if (a === 'fwd') goScene(scene + 1);
    else if (a === 'up') goReel(cur - 1);
    else if (a === 'down' || a === 'next') goReel(cur + 1);
    else if (a === 'again') { scene = 0; play(); }
    else if (a === 'like' && r) { if (R.data.salvati[r.id]) delete R.data.salvati[r.id]; else R.data.salvati[r.id] = today(); R.save(); paint(); }
    else if (a === 'voce') { R.data.voce = !R.data.voce; if (!R.data.voce) stopVoice(); R.save(); paint(); }
    else if (a === 'vel') { const v = [1, 1.25, 1.5, 0.75]; R.data.vel = v[(v.indexOf(R.data.vel || 1) + 1) % v.length]; R.save(); paint(); }
    else if (a === 'tav' && r && r.tav && L.openTav) { pause(); L.openTav(r.tav); }
    else if (a === 'fc' && r && r.key && PI && PI.addCard) { const m = R.data.miei[r.key]; for (const c of m.fc) PI.addCard(c.q, c.a, m.ex || 'mec', null); m.fcFatte = true; R.save(); build(); paint(); }
  };
  const f = $('rlNew'); if (f) f.onsubmit = e => { e.preventDefault(); crea(); };
  el.onkeydown = e => {
    if (!e.target.closest('#rlStage')) return;
    const k = { ArrowRight: () => goScene(scene + 1), ArrowLeft: () => goScene(scene - 1), ArrowDown: () => goReel(cur + 1), ArrowUp: () => goReel(cur - 1), ' ': () => (playing ? pause() : play()) }[e.key];
    if (k) { e.preventDefault(); k(); }
  };
  // scorrimento verticale (dito o rotella) = cambia video, come nei reel
  let y0 = null, x0 = null, lastWheel = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('#rlStage')) { y0 = e.clientY; x0 = e.clientX; } });
  el.addEventListener('pointerup', e => { if (y0 == null) return; const dy = e.clientY - y0, dx = e.clientX - x0; y0 = null; if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.5) goReel(cur + (dy < 0 ? 1 : -1)); });
  el.addEventListener('wheel', e => { if (!e.target.closest('#rlStage')) return; e.preventDefault(); const now = Date.now(); if (now - lastWheel < 700 || Math.abs(e.deltaY) < 30) return; lastWheel = now; goReel(cur + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
}

/* ---------- «Crea un video» ---------- */
function bestTav(q) {
  const M = T(); if (!M) return null;
  const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ws = n(q).split(/[^a-z0-9]+/).filter(w => w.length > 3);
  if (!ws.length) return null;
  let best = null, bs = 0;
  for (const id of M.LIST) { const f = M.F[id]; if (!(f.passi || []).length) continue; const t = n(f.titolo + ' ' + (f.didascalia || '')); const s = ws.filter(w => t.includes(w.slice(0, Math.max(4, w.length - 2)))).length / ws.length; if (s > bs) { bs = s; best = id; } }
  return bs >= 0.5 ? best : null;
}
async function crea() {
  const q = String($('rlQ').value || '').trim().slice(0, 200), ex = $('rlEx').value, nCap = +$('rlLen').value || 5, msg = $('rlMsg');
  if (!q) return;
  await L.busy(document.querySelector('#rlNew button[type=submit]'), msg, async () => {
    let fonti = [], estr = '';
    if (ex && L.searchIn) {
      msg.textContent = 'Cerco l\'argomento nel tuo materiale…';
      try { const hits = await L.searchIn([ex], q, 6); fonti = hits.map(h => `${h.s}${h.p ? ', p. ' + h.p : ''}`); estr = hits.map((h, i) => `[${i + 1}] (${h.s}${h.p ? ' p. ' + h.p : ''}) ${String(h.t).slice(0, 900)}`).join('\n\n'); } catch (e) { console.warn(e); }
    }
    const tav = bestTav(q), M = T(), f = tav && M.F[tav];
    msg.textContent = 'Scrivo il copione della video-lezione…';
    const exName = ex && PI && PI.E && PI.E[ex] ? PI.E[ex].n : '';
    const r = await L.askJson(`Sei un docente universitario che prepara una video-lezione breve, verticale, in stile video-protocollo scientifico, in italiano, per studiare «${q}»${exName ? ' (esame: ' + exName + ')' : ''}. Il testo di ogni scena viene letto ad alta voce mentre scorre: frasi complete, precise, da manuale, senza riempitivi.
${estr ? 'Basati SOLO su questi estratti del materiale del corso; quando usi un estratto indica il suo numero in "fonte". Se manca qualcosa di essenziale dillo invece di inventare.\n' + estr : 'Usa conoscenze di livello universitario, solo fatti verificabili.'}
${f ? `C'è una figura animata «${f.titolo}» con questi passi: ${f.passi.map((p, i) => i + ': ' + String(p.testo).slice(0, 160)).join(' | ')}. Quando una scena spiega quello che mostra un passo, metti in "passo" il suo numero; altrimenti null.` : ''}
Struttura in ${nCap} scene: 1 «Introduzione» (che cos'è e perché conta), poi il meccanismo o i concetti passo per passo, un esempio o un dato sperimentale, gli errori da evitare. Ogni scena: "capitolo" (2-4 parole), "testo" (2-4 frasi), "chiavi" (2-4 termini chiave).
Rispondi solo con JSON: {"titolo":"…","scene":[{"capitolo":"…","testo":"…","chiavi":["…"],"passo":null,"fonte":[1]}],"riassunto":["4-6 punti"],"quiz":[{"domanda":"…","opzioni":["…","…","…"],"giusta":0,"spiegazione":"…"}],"flashcard":[{"q":"…","a":"…"}]}
quiz: 3 domande. flashcard: 4-6.`);
    const sc = (Array.isArray(r && r.scene) ? r.scene : []).slice(0, 10).map(s => ({
      cap: String(s && s.capitolo || '').slice(0, 60), testo: String(s && s.testo || '').slice(0, 1200),
      chiavi: (Array.isArray(s && s.chiavi) ? s.chiavi : []).slice(0, 4).map(x => String(x).slice(0, 40)),
      step: f && Number.isInteger(s && s.passo) && s.passo >= 0 && s.passo < f.passi.length ? s.passo : (f ? -1 : null),
      fonte: (Array.isArray(s && s.fonte) ? s.fonte : []).filter(n => Number.isInteger(n) && n >= 1 && n <= fonti.length)
    })).filter(s => s.testo);
    if (!sc.length) throw { code: 'invalid_json' };
    const k = L.uid();
    R.data.miei[k] = {
      titolo: String(r.titolo || q).slice(0, 120), fonte: exName || 'Argomento libero', ex: ex || '', tav: tav || '', at: new Date().toISOString(), fonti,
      scene: sc.concat([{ fine: true, cap: 'Riassunto' }]),
      riassunto: (Array.isArray(r.riassunto) ? r.riassunto : []).slice(0, 8).map(x => String(x).slice(0, 300)),
      quiz: (Array.isArray(r.quiz) ? r.quiz : []).slice(0, 5).filter(x => x && Array.isArray(x.opzioni) && x.opzioni.length >= 2).map(x => ({ d: String(x.domanda || '').slice(0, 300), o: x.opzioni.slice(0, 4).map(o => String(o).slice(0, 200)), g: Math.max(0, Math.min(x.opzioni.length - 1, +x.giusta || 0)), s: String(x.spiegazione || '').slice(0, 500), r: null })),
      fc: (Array.isArray(r.flashcard) ? r.flashcard : []).slice(0, 8).filter(c => c && c.q && c.a).map(c => ({ q: String(c.q).slice(0, 400), a: String(c.a).slice(0, 800) }))
    };
    R.save(); msg.textContent = '';
    tab = 'miei'; cur = 0; scene = 0; playing = false; figFor = ''; render();
  });
}

L.show_reel = render;
const stopAll = () => { if (playing || tts) { playing = false; tok++; stopVoice(); } };
window.addEventListener('hashchange', () => { if (location.hash !== '#reel') stopAll(); });
R.on(() => { if (location.hash === '#reel' && !playing) paint(); });
if (location.hash === '#reel') render();
})();
