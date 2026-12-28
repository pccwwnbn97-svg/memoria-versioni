/* Profilo: riepilogo dello studio, grafici e galleria dei file generati. */
(() => {
const PI = window.PIANO, L = window.LAB, G = () => window.GUIDA;
if (!PI || !L) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E, ORDER = PI.ORDER;
const FM = /Mac/i.test(navigator.platform || navigator.userAgent) ? 'Finder' : /Win/i.test(navigator.platform || navigator.userAgent) ? 'Esplora file' : 'cartella';
const GRAD = (window.NS_PROFILE || {}).scadenza || '2099-12-31', SES_MIN = 160;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtD = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
const hrs = m => { const h = m / 60; return h >= 10 ? Math.round(h) + '' : h.toFixed(1).replace('.', ','); };
// minuti del piano in un giorno: la somma dei minuti veri delle sue sessioni (PIANO.minPiano), più lo studio libero
const planMin = (d, st) => PI.minPiano ? PI.minPiano(d) : st.days[d] === 'ok' ? SES_MIN : st.days[d] === 'half' ? SES_MIN / 2 : 0;
const minOf = (d, st) => { let m = planMin(d, st); for (const f of Object.values(st.free || {})) if (f.d === d) m += +f.min || 0; return m; };

/* ---------------- numeri chiave ---------------- */
function stats() {
  const st = PI.st, t = PI.today();
  let tot = 0; const days = new Set([...Object.keys(st.days), ...Object.keys(st.sedute || {}), ...Object.values(st.free || {}).map(f => f.d)]);
  for (const d of days) if (d <= t) tot += minOf(d, st);
  // giorni con un po' di studio (niente «giorni di fila»: non si conta chi interrompe)
  const giorniStudio = new Set([...Object.keys(st.sedute || {}), ...Object.keys(st.days || {}), ...Object.values(st.free || {}).map(f => f && f.d).filter(Boolean)]);
  let streak = 0; for (const d of giorniStudio) if (d <= t && minOf(d, st) > 0) streak++;
  const cards = Object.values(st.cards || {});
  const weak = Object.values(st.weak || {});
  const ses = G() ? G().sessions() : {};
  const sesDone = Object.values(ses).filter(x => x && x.done && Object.values(x.done).some(Boolean)).length;
  const files = G() ? G().files().length : 0;
  const sup = ((window.NS_PROFILE || {}).superati || []).filter(f => !f.idoneita).length, passed = ORDER.filter(k => PI.exStatus(k) === 'passed').length + sup, tutti = ORDER.length + sup;
  return { tot, streak, cards, weak, sesDone, files, passed, tutti, ses };
}
function renderTop() {
  const s = stats(), f = L.fattiStats ? L.fattiStats() : null, t = PI.today(), dl = PI.diff(t, GRAD);
  const hr = new Date().getHours();
  $('pfH').textContent = (hr < 13 ? 'Buongiorno' : hr < 18 ? 'Buon pomeriggio' : 'Buonasera') + ', ecco il tuo studio';
  const nx = PI.nextExam && PI.nextExam();
  if (L.funzione && !L.funzione('appelli')) $('pfSub').textContent = (window.NS_PROFILE || {}).corsoDiLaurea || 'Il tuo percorso';   // niente scadenze d'esame
  else $('pfSub').textContent = `${(window.NS_PROFILE || {}).corsoDiLaurea || 'Il tuo percorso'} · ${dl > 0 ? dl + ' giorni alla scadenza (' + GRAD.split('-').reverse().join('/') + ')' : 'scadenza raggiunta'}${nx ? ' · prossimo esame: ' + E[nx.id].k + ' il ' + fmtD(nx.ex) : ''}`;
  const k = [
    [hrs(s.tot), 'ore di studio registrate'],
    [s.streak, s.streak === 1 ? 'giorno con studio' : 'giorni con studio'],
    [s.sesDone, 'sessioni guidate'],
    [s.cards.length, 'flashcard nel mazzo'],
    [s.files, 'file nella galleria'],
  ];
  // esami, voti e CFU solo dove ci sono (web/modalita.js: PhD e Curiosi non li hanno)
  const fz = x => !L.funzione || L.funzione(x);
  if (fz('appelli')) k.push([`${s.passed}/${s.tutti}`, 'esami superati']);
  if (f && f.media && fz('media')) k.push([f.media.toFixed(2).replace('.', ','), 'media degli esami fatti']);
  if (f && f.cfu && fz('cfu')) k.push([f.cfu, 'CFU degli esami fatti']);
  $('pfKpi').innerHTML = k.map(([b, l]) => `<div class="kpi"><b>${H(b)}</b><span>${H(l)}</span></div>`).join('');
}

/* ---------------- grafici ---------------- */
function weeks() {
  const st = PI.st, t = PI.today(), d0 = pd(t), mon = addD(t, -((d0.getDay() + 6) % 7));
  const out = [];
  for (let w = 7; w >= 0; w--) {
    const s0 = addD(mon, -7 * w); let p = 0, f = 0, n = 0;
    for (let i = 0; i < 7; i++) { const d = addD(s0, i); if (d > t) break; p += planMin(d, st); f += minOf(d, st) - planMin(d, st); if (st.days[d] === 'ok') n++; }
    out.push({ s0, p, f, n });
  }
  return out;
}
function renderWeeks() {
  const W = weeks(), max = Math.max(60, ...W.map(w => w.p + w.f));
  const nice = Math.ceil(max / 60 / 2) * 2 * 60;
  const ticks = [0, .5, 1].map(r => Math.round(nice * r));
  $('pfWeeks').innerHTML = `<div class="ch"><div class="chhead"><h3>Ore di studio per settimana</h3><div class="leg"><span><i class="sw p"></i>Piano</span><span><i class="sw f"></i>Studio libero</span></div></div>
    <div class="cbars" role="img" aria-label="Ore di studio nelle ultime 8 settimane">
      <div class="cgrid">${ticks.slice().reverse().map(v => `<span>${hrs(v)} h</span>`).join('')}</div>
      ${W.map(w => { const tot = w.p + w.f; return `<div class="cb" tabindex="0" title="Settimana del ${fmtD(w.s0)}: ${hrs(tot)} h (${hrs(w.p)} da piano, ${hrs(w.f)} libero), ${w.n} giorni completati">
        <div class="cstack" style="height:${tot / nice * 100}%">${w.f ? `<i class="f" style="flex:${w.f}"></i>` : ''}${w.p ? `<i class="p" style="flex:${w.p}"></i>` : ''}</div>
        <span class="cv">${tot ? hrs(tot) : ''}</span><span class="cl">${fmtD(w.s0).slice(0, 5)}</span></div>`; }).join('')}
    </div></div>`;
  const st = PI.st, t = PI.today(), start = addD(W[0].s0, 0), cells = [];
  for (let i = 0; i < 56; i++) { const d = addD(start, i); const m = d > t ? -1 : minOf(d, st); cells.push(`<i class="hc l${m < 0 ? 'x' : m === 0 ? 0 : m < 60 ? 1 : m < 140 ? 2 : 3}" title="${fmtD(d)}: ${m < 0 ? 'futuro' : m ? hrs(m) + ' h' : 'nessuno studio'}"></i>`); }
  $('pfHeat').innerHTML = `<div class="ch"><div class="chhead"><h3>Calendario</h3><div class="leg"><span>meno</span><i class="hc l0"></i><i class="hc l1"></i><i class="hc l2"></i><i class="hc l3"></i><span>più</span></div></div>
    <div class="hgrid"><div class="hdays"><span>lun</span><span></span><span>mer</span><span></span><span>ven</span><span></span><span>dom</span></div><div class="hcells">${cells.join('')}</div></div></div>`;
}
// appelli aggiunti o tolti dal profilo: valgono anche per il planner
let appelliPronti = false;
function appelliEventi() {
  if (appelliPronti || !$('pfEx')) return; appelliPronti = true;
  $('pfEx').addEventListener('click', e => { const b = e.target.closest('[data-appdel]'); if (b) { PI.delAppello(b.dataset.appdel, b.dataset.d); renderExams(); } });
  $('pfEx').addEventListener('change', e => { const k = e.target.dataset.appadd; if (k) { PI.addAppello(k, e.target.value); renderExams(); } });
}
function renderExams() {
  appelliEventi();
  const P = PI.P, st = PI.st, t = PI.today();
  const rows = ORDER.map(k => {
    // esame diviso in moduli: si contano gli argomenti dei moduli e si mostra il prossimo appello tra i loro
    const e = E[k], ids = e.modSep ? Object.keys(E).filter(id => E[id].padre === k) : [k];
    const tot = ids.reduce((a, id) => a + E[id].u.length, 0) || 1, done = new Set();
    // argomenti fatti: dalle sessioni svolte, legate al codice dell'argomento (vale anche se il piano è cambiato)
    // un solo stato per argomento (spunta della pagina «Argomenti», sessioni svolte, argomenti uniti): PIANO.argStato
    for (const id of ids) for (const x of E[id].u) if (x[2] && (PI.argStato ? PI.argStato(x[2]) : false)) done.add(id + ':' + x[2]);
    if (!PI.argStato) for (const R of Object.values(st.sedute || {})) for (const r of Object.values(R || {})) if (r && r.esito === 'ok' && r.uid && ids.includes(r.ex)) done.add(r.ex + ':' + r.uid);
    const b = P && P.blocks.filter(x => ids.includes(x.id) && PI.exStatus(x.id) !== 'passed').sort((p, q) => p.ex < q.ex ? -1 : 1)[0] || (P && P.blocks.find(x => x.id === k)), status = PI.exStatus(k), g = st.exams[k] && st.exams[k].grade;
    const pct = status === 'passed' ? 100 : Math.round(done.size / tot * 100);
    const cards = Object.values(st.cards || {}).filter(c => c.ex === k).length;
    const weak = Object.values(st.weak || {}).filter(w => w.ex === k && !w.done).length;
    return `<div class="pfr" data-k="${H(k)}"><div class="exn"><i style="background:${e.c}"></i><b>${H(e.k)}</b><span class="small mut">${status === 'passed' ? 'superato' + (g ? ' · ' + H(g) : '') : b ? 'appello ' + fmtD(b.ex) + (b.ex >= t ? ' · tra ' + PI.diff(t, b.ex) + ' g' : '') : 'appello da inserire'}</span>${e.modSep ? `<span class="small mut">${ids.filter(id => E[id].votoMod).length} di ${ids.length} moduli con voto</span>` : ''}${status !== 'passed' && PI.appelliEd && !e.modSep ? PI.appelliEd(k) : ''}</div>
      <div class="exbar" title="${done.size} argomenti su ${tot} studiati"><i style="width:${pct}%;background:${e.c}"></i></div>
      <div class="exnum"><b>${pct}%</b><span class="small mut">${done.size}/${tot} argomenti · ${cards} carte · ${weak} punti deboli</span></div></div>`;
  });
  $('pfEx').innerHTML = `<div class="ch"><div class="chhead"><h3>Avanzamento per esame</h3><span class="small mut">argomenti del piano segnati come fatti</span></div>${rows.join('')}</div>` + cardChart();
}
function cardChart() {
  const C = Object.values(PI.st.cards || {}), t = PI.today();
  const g = [['Nuove', C.filter(c => !c.step).length, 'n'], ['In consolidamento', C.filter(c => c.step >= 1 && c.step < 4).length, 'm'], ['Consolidate', C.filter(c => c.step >= 4).length, 'c']];
  const due = C.filter(c => c.due <= t).length, max = Math.max(1, ...g.map(x => x[1]));
  return `<div class="ch"><div class="chhead"><h3>Flashcard</h3><span class="small mut">${due} da ripassare oggi</span></div>
    ${g.map(([l, n, c]) => `<div class="hrow" title="${l}: ${n}"><span>${l}</span><div class="hbar"><i class="${c}" style="width:${n / max * 100}%"></i></div><b>${n}</b></div>`).join('')}</div>`;
}
function lineChart(pts, max, unit, label, color, min) {
  min = min || 0;
  // con meno di 3 sessioni il grafico non dice niente: non compare
  if (pts.length < 3) return '';
  const W = 560, Hh = 180, pl = 46, pr = 12, pt = 12, pb = 26, n = pts.length;
  const x = i => pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)), y = v => pt + (1 - (v - min) / (max - min)) * (Hh - pt - pb);
  const avg = pts.reduce((a, p) => a + p.v, 0) / n;
  const grid = [0, .5, 1].map(r => { const v = Math.round(min + (max - min) * r); return `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" class="tk">${v}${unit}</text>`; }).join('');
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  return `<div class="ch"><div class="chhead"><h3>${label}</h3><span class="small mut">media ${avg.toFixed(0)}${unit} su ${n}</span></div>
    <svg viewBox="0 0 ${W} ${Hh}" class="lc" role="img" aria-label="${H(label)}">${grid}<path d="${path}" fill="none" stroke="${color}" stroke-width="2"/>
    ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="${color}" stroke="var(--card)" stroke-width="2"><title>${fmtD(p.d)} · ${H(E[p.ex] ? E[p.ex].k : '')}: ${p.v}${unit}</title></circle>`).join('')}
    ${n > 1 ? `<text x="${x(0)}" y="${Hh - 6}" class="tk">${fmtD(pts[0].d).slice(0, 5)}</text><text x="${x(n - 1)}" y="${Hh - 6}" text-anchor="end" class="tk">${fmtD(pts[n - 1].d).slice(0, 5)}</text>` : ''}</svg></div>`;
}
function renderSessions() {
  const ses = G() ? G().sessions() : {}, ds = Object.keys(ses).sort();
  const cov = [], vot = [];
  for (const d of ds) { const x = ses[d]; if (!x || !x.fb) continue;
    const c = x.fb.bp1 && +x.fb.bp1.copertura; if (c >= 0 && c <= 100) cov.push({ d, v: Math.round(c), ex: x.ex });
    const o = x.fb.oral && +x.fb.oral.voto; if (o >= 18 && o <= 30) vot.push({ d, v: o, ex: x.ex }); }
  // Storico (punto 9): due grafici piccoli, richiamo iniziale e orale simulato; senza dati la parte non compare
  const g = lineChart(cov.slice(-20), 100, '%', 'Richiamo iniziale', '#d4336c') + lineChart(vot.slice(-20), 30, '', 'Orale simulato: voto', '#3d6fe0', 18);
  $('pfSes').innerHTML = g ? `<div class="pf2 pfmini">${g}</div>` : '';
  const sez = $('pf-sessioni'); if (sez) sez.classList.toggle('vuota', !g);
}

/* ---------------- galleria ---------------- */
let gEx = 'all', gTy = 'all', gQ = '', scanned = [], excerpts = {};
const tyOf = f => f.ty === 'sessione' ? 'sessione' : 'chat';
const TYL = { chat: 'Dalla chat', sessione: 'Appunti di sessione' };
function allFiles() {
  const own = G() ? G().files() : [], seen = new Set(own.filter(f => f.path).map(f => f.path));
  return [...own, ...scanned.filter(f => !seen.has(f.path))].sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
async function scan(manual) {
  const g = G(); if (!g || !g.fsOk()) { if (manual) $('glMsg').textContent = 'Per cercare i file nelle cartelle apri l\'app installata e collega le cartelle.'; return; }
  const desk = g.desk(), out = [];
  for (const k of ORDER) {
    const base = g.exDir(k) + '/APPUNTI SESSIONI';
    for (const [dir, ty] of [[base, 'sessione'], [base + '/Chat', 'chat']]) {
      let ents = []; try { ents = await desk.fs.readdir(dir); } catch (e) { continue; }
      for (const x of ents) if (!x.isDirectory && /\.md$/i.test(x.name)) {
        const p = dir + '/' + x.name; let at = (x.name.match(/^\d{4}-\d\d-\d\d/) || [''])[0];
        try { const s = await desk.fs.stat(p); at = new Date(s.mtimeMs).toISOString(); } catch (e) {}
        out.push({ id: 'fs:' + p, name: x.name, ex: k, at, path: p, ty });
      }
    }
  }
  scanned = out;
  if (manual) $('glMsg').textContent = `Trovati ${out.length} file nelle cartelle APPUNTI SESSIONI.`;
  renderGallery();
}
async function excerpt(f) {
  if (excerpts[f.id] != null) return;
  excerpts[f.id] = '';
  let t = f.text || '';
  const g = G();
  if (!t && f.path && g && g.fsOk()) { try { t = await g.desk().fs.readFile(f.path, 'utf8'); } catch (e) { t = ''; } }
  excerpts[f.id] = t.replace(/^#.*\n+/, '').replace(/^\*.*\*\n+/, '').replace(/[#*_>`\[\]]/g, '').replace(/\(https?:[^)]*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
  const el = document.querySelector(`.glc[data-id="${CSS.escape(f.id)}"] .gle`); if (el) el.textContent = excerpts[f.id];
}
function renderGallery() {
  const fs = allFiles();
  const exs = ORDER.filter(k => fs.some(f => f.ex === k));
  $('glEx').innerHTML = [['all', 'Tutti gli esami'], ...exs.map(k => [k, E[k].k])].map(([k, l]) => `<button type="button" data-ex="${k}" aria-pressed="${gEx === k}">${k !== 'all' ? `<i style="background:${E[k].c}"></i>` : ''}${H(l)}</button>`).join('');
  $('glTy').innerHTML = [['all', 'Tutto'], ['chat', 'Dalla chat'], ['sessione', 'Appunti di sessione']].map(([k, l]) => `<button type="button" data-ty="${k}" aria-pressed="${gTy === k}">${l}</button>`).join('');
  const q = gQ.trim().toLowerCase();
  const list = fs.filter(f => (gEx === 'all' || f.ex === gEx) && (gTy === 'all' || tyOf(f) === gTy) && (!q || f.name.toLowerCase().includes(q)));
  $('glGrid').innerHTML = list.length ? list.slice(0, 120).map(f => { const e = E[f.ex] || { k: '', c: '#999' }, title = f.name.replace(/^\d{4}-\d\d-\d\d - /, '').replace(/\.md$/i, ''), ty = tyOf(f);
    return `<article class="glc" data-id="${H(f.id)}" style="--c:${e.c}"><button type="button" class="glo" data-open="${H(f.id)}"><span class="glt">${H(TYL[ty])}</span><b>${H(title)}</b><span class="gle">${H(excerpts[f.id] || '')}</span></button>
      <footer><span class="glx"><i></i>${H(e.k)}</span><span>${fmtD(f.at)}</span>${f.path ? `<button type="button" class="x" data-show="${H(f.id)}" aria-label="Mostra in ${FM}" title="Mostra in ${FM}">↗</button>` : ''}</footer></article>`; }).join('')
    : `<div class="glempty"><b>${fs.length ? 'Nessun file con questi filtri.' : 'La galleria è vuota.'}</b><p class="mut">${fs.length ? 'Cambia esame, tipo o ricerca.' : 'Salva una risposta della chat con «Salva file», oppure gli appunti di una sessione dalla sezione dei file: li ritrovi qui.'}</p></div>`;
  list.slice(0, 40).forEach(excerpt);
}
function wire() {
  $('glQ').addEventListener('input', e => { gQ = e.target.value; renderGallery(); });
  $('glEx').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { gEx = b.dataset.ex; renderGallery(); } });
  $('glTy').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { gTy = b.dataset.ty; renderGallery(); } });
  $('glScan').onclick = () => scan(true);
  $('glGrid').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const g = G();
    const f = allFiles().find(x => x.id === (b.dataset.open || b.dataset.show)); if (!f || !g) return;
    if (b.dataset.open) { if (f.path && g.fsOk()) g.viewFile(f.path); else if (f.text) g.viewNote(f.name, f.text); else $('glMsg').textContent = 'Questo file è nella cartella del computer: aprilo dall\'app installata.'; }
    if (b.dataset.show && f.path && g.desk()) g.desk().shell.showItemInFolder(f.path).catch(() => { $('glMsg').textContent = 'File non trovato: forse è stato spostato.'; });
  });
}
let wired = false, scannedOnce = false;
// lingua dell'interfaccia: si sceglie qui e nella configurazione iniziale
function lingua() {
  const box = $('pfLang'); if (!box || !window.I18N || box.firstChild) return;
  box.innerHTML = window.I18N.select('id="pfLangSel" aria-label="Lingua dell\'app"');
  $('pfLangSel').addEventListener('change', e => window.I18N.set(e.target.value));
}
L.show_profilo = () => {
  lingua();
  if (!wired) { wired = true; wire(); }
  try { renderTop(); renderWeeks(); renderExams(); renderSessions(); renderGallery(); } catch (e) { console.warn(e); }
  if (!scannedOnce && G() && G().fsOk()) { scannedOnce = true; scan(false); }
};
// «Esami da fare» è una pagina del Profilo: stessi dati, disegnati con la panoramica
L.show_dafare = () => L.show_profilo();
window.addEventListener('piano-update', () => { if (!$('v-profilo').hidden || !$('v-dafare').hidden) L.show_profilo(); });
if (location.hash === '#profilo' || location.hash === '#dafare') L.show_profilo();
})();
