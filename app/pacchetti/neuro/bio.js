/* Bioinformatica: libreria di script e pipeline (esecuzione locale), editor con esercizi,
   documenti, cardini dei linguaggi, terminale. Usa il desktop app per file e processi. */
(function () {
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const D = window.BIODATA, LAB = window.LAB, Lg = D.L;
const ROOT0 = ((window.NS_PROFILE || {}).cartelle || {}).bioinformatica || '~';
const SUB0 = ['10_Progetti', '20_Studio'];
const SKIP0 = ['.git', '.venv', 'venv', 'env', 'renv', 'node_modules', '__pycache__', 'site-packages', 'library', 'lib', 'Library', '.ipynb_checkpoints', '.Rproj.user', '.snakemake', 'miniconda3', 'anaconda3', '90_Archivio', 'R-library', 'packrat', '.cache'];
const SCRIPT = { py: 'py', r: 'r', rmd: 'rmd', qmd: 'qmd', sh: 'sh', bash: 'sh', zsh: 'sh', ipynb: 'ipynb', nf: 'nf', smk: 'smk', m: 'm' };
const DOC = new Set(['pdf', 'docx', 'pptx', 'md', 'txt', 'html', 'ipynb', 'rmd', 'qmd', 'csv', 'tsv', 'png', 'jpg', 'jpeg', 'svg', 'xlsx']);
const LBADGE = { py: 'Python', r: 'R', rmd: 'R Markdown', qmd: 'Quarto', sh: 'Bash', ipynb: 'Notebook', nf: 'Nextflow', smk: 'Snakemake', m: 'MATLAB' };
const PIPE = /^(run|workflow|pipeline|main|make_|snakefile|makefile)|run_?pipeline|run_project|\.nf$|\.smk$/i;

/* ---------- stato salvato ---------- */
const ST = LAB.bioStore;
const st = () => { const d = ST.data; d.cfg = d.cfg || {}; d.runs = d.runs || []; d.ex = d.ex || {}; d.custom = d.custom || []; d.cards = d.cards || {}; d.notes = d.notes || {}; d.quiz = d.quiz || {}; return d; };
const save = () => ST.save();
const cfg = () => st().cfg;
const root = () => (cfg().root || ROOT0).replace(/\/+$/, '');
const subs = () => (cfg().subs && cfg().subs.length ? cfg().subs : SUB0);
const skip = () => new Set(cfg().skip && cfg().skip.length ? cfg().skip : SKIP0);

/* ---------- desktop ---------- */
let desk = null, home = '', fsOk = false;
const deskP = (window.claude && window.claude.use ? window.claude.use('desktop') : Promise.resolve(null)).then(d => { desk = d; return d; }).catch(() => null);
async function perm(ask) {
  await deskP;
  if (!desk || !desk.fs) return false;
  let s = 'prompt'; try { s = await desk.permissions.state('full-access'); } catch (e) {}
  if (s !== 'granted' && ask) { try { const r = await desk.permissions.request(['full-access']); s = r['full-access']; } catch (e) { s = 'denied'; } }
  fsOk = s === 'granted';
  if (fsOk && !home) { try { home = await desk.os.homedir(); } catch (e) {} }
  return fsOk;
}
const abs = p => p.startsWith('~') && home ? home + p.slice(1) : p;
const relDir = (p, d) => { const r = relTo(p, d), i = r.lastIndexOf('/'); return i < 0 ? '' : r.slice(0, i); };
const tilde = p => home && p.startsWith(home) ? '~' + p.slice(home.length) : p;
const base = p => p.replace(/\/+$/, '').split('/').pop();
const dirOf = p => { const a = p.replace(/\/+$/, '').split('/'); a.pop(); return a.join('/') || '/'; };
const extOf = n => { const m = /\.([^./]+)$/.exec(n); return m ? m[1].toLowerCase() : ''; };
const sq = s => "'" + String(s).replace(/'/g, "'\\''") + "'";
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;
const noDesk = () => `<div class="bnote"><p>Questa parte usa i file e i programmi del tuo Mac: funziona nell'app installata dal Claude desktop app (menu dell'artifact → «Installa come app»).</p></div>`;
const askAccess = () => `<div class="bnote"><p>Per leggere i tuoi script in <b>${H(root())}</b> ed eseguirli, l'app ha bisogno dell'accesso ai file e ai programmi del computer.</p><button class="btn pri" type="button" data-b="grant">Dai l'accesso</button></div>`;

/* ---------- markup ---------- */
function mount() {
  const v = $('v-bio'); if (!v || v.dataset.m) return; v.dataset.m = 1;
  v.innerHTML = `<header class="band top"><div class="wrap">
    <h1>Bioinformatica</h1>
    <p class="sub">I tuoi script e le pipeline in <span id="bRootT"></span>, da lanciare con un clic e leggere l'output qui. Un editor per scrivere codice ed esercitarti, i documenti di studio e i cardini di Python, R e Bash.</p>
    <div class="tabs" role="tablist" id="bTabs">
      <button class="tab on" type="button" data-t="lib" role="tab" aria-selected="true">Script e pipeline</button>
      <button class="tab" type="button" data-t="code" role="tab" aria-selected="false">Scrivi ed esercitati</button>
      <button class="tab" type="button" data-t="docs" role="tab" aria-selected="false">Documenti</button>
      <button class="tab" type="button" data-t="lang" role="tab" aria-selected="false">Cardini dei linguaggi</button>
      <button class="tab" type="button" data-t="term" role="tab" aria-selected="false">Terminale</button>
    </div></div></header>
  <section class="band"><div class="wrap">
    <div class="bpane" data-p="lib">
      <div class="brow"><input id="bQ" type="search" placeholder="Cerca uno script, un progetto, una cartella…" aria-label="Cerca script">
        <select id="bLang" aria-label="Linguaggio"><option value="">Tutti i linguaggi</option>${Object.entries(LBADGE).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <button class="btn" type="button" data-b="scan">Aggiorna l'elenco</button>
        <button class="btn" type="button" data-b="cfg">Cartelle</button></div>
      <div id="bCfg" class="card bcfg" hidden></div>
      <p class="msg" id="bMsg" aria-live="polite"></p>
      <div class="blib"><div id="bProj" class="bproj"></div><div id="bRun" class="brun"></div></div>
    </div>
    <div class="bpane" data-p="code" hidden>
      <div class="bcode">
        <div class="card bed">
          <div class="brow"><select id="eLang" aria-label="Linguaggio"><option value="py">Python</option><option value="r">R</option><option value="sh">Bash</option></select>
            <input id="eName" placeholder="nome del file (facoltativo)" aria-label="Nome del file">
            <button class="btn pri" type="button" data-b="erun">▶ Esegui</button>
            <button class="btn" type="button" data-b="echeck" id="eCheckB" hidden>Verifica l'esercizio</button>
            <button class="btn" type="button" data-b="esave">Salva come file</button></div>
          <div class="edw"><pre class="egut" id="eGut" aria-hidden="true"></pre><textarea id="eTa" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Codice"></textarea></div>
          <p class="small mut" id="eInfo"></p>
          <pre class="bout" id="eOut" aria-live="polite"></pre>
          <div class="brow"><span class="small mut">Chiedi a Claude:</span>
            <button class="btn sm" type="button" data-b="eask" data-q="spiega">Spiegami il codice</button>
            <button class="btn sm" type="button" data-b="eask" data-q="errore">Perché non funziona?</button>
            <button class="btn sm" type="button" data-b="eask" data-q="hint">Dammi un indizio</button>
            <button class="btn sm" type="button" data-b="eask" data-q="migliora">Come lo scriverebbe un esperto?</button></div>
          <div id="eAsk" class="bask" aria-live="polite"></div>
        </div>
        <div class="card bexl">
          <h3>Esercizi</h3>
          <div class="brow"><select id="xLang" aria-label="Linguaggio degli esercizi"><option value="">Tutti</option><option value="py">Python</option><option value="r">R</option><option value="sh">Bash</option></select><span class="small mut" id="xProg"></span></div>
          <div id="xList" class="xlist"></div>
          <details class="bgen"><summary>Genera un esercizio nuovo con Claude</summary>
            <div class="brow"><select id="gLang" aria-label="Linguaggio"><option value="py">Python</option><option value="r">R</option><option value="sh">Bash</option></select>
            <select id="gLv" aria-label="Livello"><option value="1">Facile</option><option value="2" selected>Medio</option><option value="3">Difficile</option></select></div>
            <input id="gTopic" placeholder="Argomento, es. parsing GTF, DESeq2, pandas groupby, awk" aria-label="Argomento">
            <button class="btn pri" type="button" data-b="gen">Genera</button><p class="msg" id="gMsg"></p></details>
        </div>
      </div>
    </div>
    <div class="bpane" data-p="docs" hidden>
      <div class="brow" id="dShort"></div>
      <div class="brow"><input id="dQ" type="search" placeholder="Cerca tra dispense, libri, appunti, notebook…" aria-label="Cerca documenti"></div>
      <p class="small mut" id="dPath"></p>
      <div id="dList" class="dlist"></div>
    </div>
    <div class="bpane" data-p="lang" hidden>
      <div class="brow" id="lChips"></div>
      <div class="tabs2" id="lTabs"><button type="button" class="on" data-l="voc">Vocabolario</button><button type="button" data-l="cs">Cheatsheet</button><button type="button" data-l="quiz">Quiz</button><button type="button" data-l="ask">Chiedi un concetto</button></div>
      <div id="lBody"></div>
    </div>
    <div class="bpane" data-p="term" hidden>
      <div class="brow"><button class="btn pri" type="button" data-b="tstart">Apri un terminale</button><button class="btn" type="button" data-b="tstop">Chiudi</button><span class="small mut" id="tInfo"></span></div>
      <div id="tBox" class="tbox"></div>
    </div>
  </div></section>`;
  v.addEventListener('click', onClick);
  $('bQ').addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(renderLib, 200); });
  $('bLang').onchange = renderLib;
  $('xLang').onchange = renderEx;
  $('dQ').addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(renderDocs, 200); });
  const ta = $('eTa');
  ta.addEventListener('input', () => { gutter(); st().code = { l: $('eLang').value, t: ta.value, n: $('eName').value }; clearTimeout(svT); svT = setTimeout(save, 800); });
  ta.addEventListener('scroll', () => { $('eGut').scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', edKey);
  $('eLang').onchange = () => { exCur = null; $('eCheckB').hidden = true; edInfo(); };
  const c = st().code; if (c && c.t) { ta.value = c.t; $('eLang').value = c.l || 'py'; $('eName').value = c.n || ''; } else ta.value = '# Scrivi qui il tuo codice Python, R o Bash e premi Esegui.\nseq = "ATGCGCGATTACA"\nprint(len(seq), seq.count("G") + seq.count("C"))\n';
  gutter(); edInfo();
}
let qT = 0, svT = 0, tab = 'lib';

function setTab(t) {
  tab = t;
  document.querySelectorAll('#bTabs .tab').forEach(b => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  document.querySelectorAll('#v-bio .bpane').forEach(p => { p.hidden = p.dataset.p !== t; });
  if (t === 'lib') renderLib();
  if (t === 'code') renderEx();
  if (t === 'docs') renderDocs();
  if (t === 'lang') renderLang();
  if (t === 'term') termInfo();
}

/* ---------- indice dei file ---------- */
let IDX = null, scanning = false;
try { const c = JSON.parse(localStorage.getItem('bio-idx') || 'null'); if (c && c.root && c.f) IDX = c; } catch (e) {}
async function scan() {
  if (scanning) return; if (!await perm(true)) { renderLib(); return; }
  scanning = true; msg('Leggo le cartelle…');
  const f = [], sk = skip(), t0 = Date.now(); let nd = 0;
  async function walk(dir, depth) {
    if (depth > 7 || f.length > 6000) return;
    let ents; try { ents = await desk.fs.readdir(dir); } catch (e) { return; }
    nd++; if (nd % 25 === 0) msg(`Leggo le cartelle… ${nd} cartelle, ${f.length} file`);
    const subs = [];
    for (const e of ents) {
      if (e.name.startsWith('.') && e.name !== '.venv') continue;
      const p = dir + '/' + e.name;
      if (e.isDirectory) { if (!sk.has(e.name) && !/^(R|python)\d|\.app$|\.Rcheck$/.test(e.name)) subs.push(p); continue; }
      const x = extOf(e.name), lower = e.name.toLowerCase();
      const k = SCRIPT[x] || (lower === 'snakefile' ? 'smk' : lower === 'makefile' ? 'sh' : '');
      if (k || DOC.has(x) || /^readme/i.test(e.name)) f.push([tilde(p), k || '', x]);
    }
    for (let i = 0; i < subs.length; i += 6) await Promise.all(subs.slice(i, i + 6).map(s => walk(s, depth + 1)));
  }
  try {
    for (const s of subs()) await walk(abs(root() + '/' + s), 0);
    IDX = { root: root(), t: Date.now(), f };
    try { localStorage.setItem('bio-idx', JSON.stringify(IDX)); } catch (e) {}
    msg(`${f.filter(x => x[1]).length} script e ${f.filter(x => !x[1]).length} documenti in ${Math.round((Date.now() - t0) / 100) / 10} s.`);
  } catch (e) { msg('Non riesco a leggere le cartelle: ' + (e.message || e)); }
  scanning = false; renderLib(); if (tab === 'docs') renderDocs();
}
const msg = t => { const m = $('bMsg'); if (m) m.textContent = t || ''; };
function projOf(p) {
  const r = root(), rel = p.startsWith(r + '/') ? p.slice(r.length + 1) : p, a = rel.split('/');
  if (a[0] === '10_Progetti' && a.length > 2) return { k: a[0] + '/' + a[1], n: a[1], dir: r + '/' + a[0] + '/' + a[1] };
  if (a.length > 2) return { k: a[0] + '/' + a[1], n: a[1] + ' · ' + a[0].replace(/^\d+_/, ''), dir: r + '/' + a[0] + '/' + a[1] };
  return { k: a[0], n: a[0], dir: r + '/' + a[0] };
}
const relTo = (p, d) => p.startsWith(d + '/') ? p.slice(d.length + 1) : p;

/* ---------- libreria ---------- */
let open = {}, sel = null;
async function renderLib() {
  const box = $('bProj'); if (!box) return;
  $('bRootT').textContent = root();
  await deskP;
  if (!desk || !desk.fs) { box.innerHTML = noDesk(); renderRun(); return; }
  if (!fsOk && !await perm(false)) { box.innerHTML = askAccess(); renderRun(); return; }
  if (!IDX || IDX.root !== root()) { box.innerHTML = '<p class="mut">Premi «Aggiorna l\'elenco» per leggere i tuoi script.</p>'; if (!scanning) scan(); return; }
  const q = $('bQ').value.trim().toLowerCase(), lf = $('bLang').value;
  const P = new Map();
  for (const [p, k] of IDX.f) {
    if (!k) continue; if (lf && k !== lf) continue;
    if (q && !p.toLowerCase().includes(q)) continue;
    const pr = projOf(p); if (!P.has(pr.k)) P.set(pr.k, { ...pr, s: [], readme: null });
    P.get(pr.k).s.push([p, k]);
  }
  for (const [p] of IDX.f) { if (/\/readme(\.md|\.txt)?$/i.test(p)) { const pr = projOf(p); if (P.has(pr.k) && dirOf(p) === pr.dir) P.get(pr.k).readme = p; } }
  if (!P.size) { box.innerHTML = `<p class="mut">${q || lf ? 'Nessuno script corrisponde.' : 'Nessuno script trovato in ' + H(root()) + '. Controlla le cartelle.'}</p>`; return; }
  const arr = [...P.values()].sort((a, b) => a.k.localeCompare(b.k, 'it', { numeric: true }));
  const auto = q || arr.length === 1;
  box.innerHTML = arr.map(pr => {
    const on = auto || open[pr.k];
    const pipes = pr.s.filter(([p]) => PIPE.test(base(p)));
    const langs = [...new Set(pr.s.map(x => x[1]))].map(k => LBADGE[k] || k).join(' · ');
    let body = '';
    if (on) {
      const groups = new Map();
      for (const s of pr.s.sort((a, b) => a[0].localeCompare(b[0], 'it', { numeric: true }))) { const g = relDir(s[0], pr.dir); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(s); }
      body = `<div class="bpb">
        <div class="brow"><button class="btn sm" type="button" data-b="pexp" data-p="${H(pr.dir)}" data-r="${H(pr.readme || '')}">Spiegami il progetto</button>${pr.readme ? `<button class="btn sm" type="button" data-b="view" data-p="${H(pr.readme)}">Leggi il README</button>` : ''}<button class="btn sm" type="button" data-b="finder" data-p="${H(pr.dir)}">Mostra nel Finder</button><button class="btn sm" type="button" data-b="tproj" data-p="${H(pr.dir)}">Terminale qui</button></div>
        <div class="bask" id="pexp-${H(pr.k.replace(/[^\w]/g, '_'))}">${st().notes[pr.dir] ? noteHtml(st().notes[pr.dir]) : ''}</div>
        ${pipes.length ? `<p class="bgh">Pipeline e lanciatori</p>${pipes.map(s => row(s, pr, true)).join('')}` : ''}
        ${[...groups.entries()].map(([g, ss]) => `<p class="bgh">${H(g || '(cartella principale)')}</p>${ss.map(s => row(s, pr)).join('')}`).join('')}
      </div>`;
    }
    return `<div class="bp${on ? ' on' : ''}"><button class="bph" type="button" data-b="ptog" data-k="${H(pr.k)}" aria-expanded="${!!on}"><span>${on ? '▾' : '▸'}</span><b>${H(pr.n)}</b><small>${pr.s.length} script · ${H(langs)}${pipes.length ? ' · ' + pipes.length + ' pipeline' : ''}</small></button>${body}</div>`;
  }).join('');
  renderRun();
}
function row([p, k], pr, pipe) {
  const runnable = k !== 'm';
  return `<div class="bsr${sel === p ? ' on' : ''}"><span class="lb l-${k}">${H(LBADGE[k] || k)}</span><button class="bsn" type="button" data-b="pick" data-p="${H(p)}" data-k="${k}" data-d="${H(pr.dir)}" title="${H(relTo(p, pr.dir))}">${H(base(p))}${pipe && relDir(p, pr.dir) ? ` <small class="mut">${H(relDir(p, pr.dir))}</small>` : ''}</button>
    <span class="bsa">${runnable ? `<button class="ib" type="button" data-b="pick" data-p="${H(p)}" data-k="${k}" data-d="${H(pr.dir)}" title="Prepara l'esecuzione" aria-label="Esegui ${H(base(p))}">▶</button>` : ''}<button class="ib" type="button" data-b="view" data-p="${H(p)}" title="Leggi" aria-label="Leggi ${H(base(p))}">👁</button><button class="ib" type="button" data-b="edit" data-p="${H(p)}" data-k="${k}" title="Apri nell'editor" aria-label="Apri nell'editor">✎</button></span></div>`;
}

/* ---------- esecuzione ---------- */
let RUN = null, envs = null;
async function interp(p, k, pdir) {
  const f = sq(p.startsWith('~') ? abs(p) : p);
  if (k === 'py') { const vpy = abs(pdir) + '/.venv/bin/python'; let py = 'python3'; try { if (await desk.fs.exists(vpy)) py = sq(vpy); } catch (e) {} return `${py} ${f}`; }
  if (k === 'r') return `Rscript ${f}`;
  if (k === 'rmd') return `Rscript -e ${sq(`rmarkdown::render(${JSON.stringify(abs(p))})`)}`;
  if (k === 'qmd') return `quarto render ${f}`;
  if (k === 'sh') return `bash ${f}`;
  if (k === 'ipynb') return `jupyter nbconvert --to notebook --execute --output ${sq(base(p).replace(/\.ipynb$/, '') + '.eseguito.ipynb')} ${f}`;
  if (k === 'nf') return `nextflow run ${f}`;
  if (k === 'smk') return `snakemake -s ${f} --cores 4`;
  return f;
}
async function pick(p, k, pdir) {
  sel = p; document.querySelectorAll('#bProj .bsr').forEach(r => r.classList.toggle('on', r.querySelector('[data-b=pick]') && r.querySelector('[data-b=pick]').dataset.p === p));
  const cmd = await interp(p, k, pdir);
  RUN = { p, k, pdir, cmd, args: (st().cfg.args || {})[p] || '', cwd: (st().cfg.cwd || {})[p] || 'proj', env: (st().cfg.envOf || {})[p] || '', out: '', state: 'ready' };
  renderRun(); $('bRun').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function renderRun() {
  const b = $('bRun'); if (!b) return;
  const runs = st().runs.slice(0, 8);
  if (!RUN) {
    b.innerHTML = `<div class="card"><h3>Esecuzione</h3><p class="mut">Scegli uno script a sinistra con ▶: qui vedi il comando, lo lanci e leggi l'output in diretta.</p>${runs.length ? histHtml(runs) : ''}</div>`;
    return;
  }
  const R = RUN, busy = R.state === 'running';
  b.innerHTML = `<div class="card"><h3>${H(base(R.p))}</h3><p class="small mut">${H(R.p)}</p>
    <label class="small" for="rArgs">Argomenti (facoltativi)</label><input id="rArgs" value="${H(R.args)}" placeholder="es. --profile validate" ${busy ? 'disabled' : ''}>
    <div class="brow"><label class="small" for="rCwd">Cartella di lavoro</label><select id="rCwd" ${busy ? 'disabled' : ''}><option value="proj" ${R.cwd === 'proj' ? 'selected' : ''}>del progetto</option><option value="dir" ${R.cwd === 'dir' ? 'selected' : ''}>dello script</option></select>
    <label class="small" for="rEnv">Ambiente</label><select id="rEnv" ${busy ? 'disabled' : ''}><option value="">sistema</option>${(envs || []).map(e => `<option ${R.env === e ? 'selected' : ''}>${H(e)}</option>`).join('')}${R.env && !(envs || []).includes(R.env) ? `<option selected>${H(R.env)}</option>` : ''}</select><button class="ib" type="button" data-b="envs" title="Leggi gli ambienti conda" aria-label="Leggi gli ambienti conda">⟳</button></div>
    <p class="small">Comando che verrà eseguito:</p><pre class="bcmd">${H(fullCmd())}</pre>
    <div class="brow">${busy ? '<button class="btn" type="button" data-b="stop">■ Ferma</button>' : `<button class="btn pri" type="button" data-b="run">▶ Esegui</button>`}
      <button class="btn sm" type="button" data-b="sexp">Spiegami lo script</button><button class="btn sm" type="button" data-b="edit" data-p="${H(R.p)}" data-k="${R.k}">Apri nell'editor</button><button class="btn sm" type="button" data-b="copy">Copia il comando</button></div>
    <p class="small" id="rStat">${statTxt()}</p>
    <div class="bask" id="sExp">${st().notes[R.p] ? noteHtml(st().notes[R.p]) : ''}</div>
    <pre class="bout" id="rOut">${H(R.out)}</pre>
    <div id="rFiles">${R.files ? filesHtml(R.files) : ''}</div>
    ${R.state === 'done' && R.code ? `<button class="btn sm" type="button" data-b="rerr">Chiedi a Claude perché è fallito</button><div class="bask" id="rErr"></div>` : ''}
  </div>${runs.length ? `<div class="card" style="margin-top:14px">${histHtml(runs)}</div>` : ''}`;
  const ra = $('rArgs'); if (ra) ra.oninput = () => { R.args = ra.value; (st().cfg.args = st().cfg.args || {})[R.p] = R.args; save(); b.querySelector('.bcmd').textContent = fullCmd(); };
  const rc = $('rCwd'); if (rc) rc.onchange = () => { R.cwd = rc.value; (st().cfg.cwd = st().cfg.cwd || {})[R.p] = R.cwd; save(); b.querySelector('.bcmd').textContent = fullCmd(); };
  const re = $('rEnv'); if (re) re.onchange = () => { R.env = re.value; (st().cfg.envOf = st().cfg.envOf || {})[R.p] = R.env; save(); b.querySelector('.bcmd').textContent = fullCmd(); };
  const o = $('rOut'); if (o) o.scrollTop = o.scrollHeight;
}
const runCwd = () => RUN.cwd === 'dir' ? dirOf(RUN.p) : RUN.pdir;
function fullCmd() { const R = RUN; return `cd ${sq(runCwd())}\n${R.env ? `conda run --no-capture-output -n ${sq(R.env)} ` : ''}${R.cmd}${R.args ? ' ' + R.args : ''}`; }
function statTxt() {
  const R = RUN; if (!R) return '';
  if (R.state === 'running') return `In esecuzione da ${fmtD(Date.now() - R.t0)}…`;
  if (R.state === 'done') return R.code === 0 ? `✓ Finito in ${fmtD(R.dt)} (codice 0).` : `✗ Terminato con codice ${R.code == null ? '—' : R.code}${R.sig ? ' (' + R.sig + ')' : ''} dopo ${fmtD(R.dt)}.`;
  if (R.state === 'error') return '✗ ' + R.err;
  return '';
}
const fmtD = ms => ms < 60e3 ? Math.round(ms / 100) / 10 + ' s' : Math.floor(ms / 60e3) + ' min ' + Math.round(ms % 60e3 / 1e3) + ' s';
function histHtml(runs) {
  return `<p class="bgh">Ultime esecuzioni</p><ul class="bhist">${runs.map((r, i) => `<li><span class="${r.code === 0 ? 'ok' : 'ko'}">${r.code === 0 ? '✓' : '✗'}</span><button type="button" class="bsn" data-b="hpick" data-i="${i}">${H(base(r.p))}</button><small class="mut">${H(new Date(r.t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))} · ${fmtD(r.dt)}</small></li>`).join('')}</ul>`;
}
let child = null, tick = 0;
async function run() {
  if (!RUN || RUN.state === 'running') return;
  if (!await perm(true)) { RUN.state = 'error'; RUN.err = 'Accesso ai programmi non concesso.'; renderRun(); return; }
  const R = RUN; R.out = ''; R.files = null; R.state = 'running'; R.t0 = Date.now(); renderRun();
  const sh = `export PATH="/opt/homebrew/bin:/usr/local/bin:/opt/anaconda3/condabin:/opt/anaconda3/bin:$HOME/micromamba/bin:$PATH"; ${R.env ? `conda run --no-capture-output -n ${sq(R.env)} ` : ''}${R.cmd}${R.args ? ' ' + R.args : ''}`;
  const out = s => { R.out += s.replace(ANSI, ''); if (R.out.length > 300000) R.out = '…\n' + R.out.slice(-250000); const o = $('rOut'); if (o && RUN === R) { const atEnd = o.scrollTop + o.clientHeight > o.scrollHeight - 30; o.textContent = R.out; if (atEnd) o.scrollTop = o.scrollHeight; } };
  try {
    child = desk.childProcess.spawn('/bin/zsh', ['-l', '-c', sh], { cwd: abs(runCwd()) });
    child.stdout.on('data', out); child.stderr.on('data', s => out(s));
    child.on('error', e => { R.state = 'error'; R.err = String(e && e.message || e); child = null; clearInterval(tick); renderRun(); });
    child.on('exit', (code, sig) => { if (R.state !== 'running') return; R.code = code; R.sig = sig; R.dt = Date.now() - R.t0; R.state = 'done'; child = null; clearInterval(tick);
      st().runs.unshift({ p: R.p, k: R.k, pdir: R.pdir, t: R.t0, dt: R.dt, code, tail: R.out.slice(-1500) }); st().runs.length = Math.min(st().runs.length, 40); save();
      renderRun(); produced(R); });
    clearInterval(tick); tick = setInterval(() => { const s = $('rStat'); if (s && RUN === R) s.textContent = statTxt(); }, 1000);
  } catch (e) { R.state = 'error'; R.err = String(e && e.message || e); renderRun(); }
}
async function produced(R) {
  const t0 = R.t0 - 2000, found = [], sk = skip();
  async function walk(d, depth) {
    if (depth > 4 || found.length > 60) return;
    let ents; try { ents = await desk.fs.readdir(abs(d)); } catch (e) { return; }
    for (const e of ents) {
      if (e.name.startsWith('.') || sk.has(e.name)) continue;
      const p = d + '/' + e.name;
      if (e.isDirectory) { await walk(p, depth + 1); continue; }
      try { const s = await desk.fs.stat(abs(p)); if (s.mtimeMs >= t0) found.push([p, s.size]); } catch (e2) {}
    }
  }
  await walk(runCwd(), 0);
  R.files = found; if (RUN === R) { const f = $('rFiles'); if (f) f.innerHTML = filesHtml(found); }
}
function filesHtml(f) {
  if (!f.length) return '<p class="small mut">Nessun file nuovo o modificato nella cartella di lavoro.</p>';
  return `<p class="bgh">File prodotti o aggiornati (${f.length})</p><ul class="bfiles">${f.map(([p, s]) => `<li><button type="button" class="bsn" data-b="view" data-p="${H(p)}">${H(relTo(p, runCwd()))}</button><small class="mut">${s > 1e6 ? (s / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(s / 1e3)) + ' KB'}</small><button class="ib" type="button" data-b="finder" data-p="${H(p)}" title="Mostra nel Finder" aria-label="Mostra nel Finder">↗</button></li>`).join('')}</ul>`;
}
async function loadEnvs() {
  if (!await perm(true)) return;
  try {
    const r = await desk.childProcess.exec(`/bin/zsh -l -c 'export PATH="/opt/anaconda3/condabin:/opt/homebrew/bin:$PATH"; conda env list 2>/dev/null; ls -1 ~/micromamba/envs 2>/dev/null | sed "s|^|$HOME/micromamba/envs/|"'`, { timeout: 20000 });
    const s = new Set();
    for (const l of r.stdout.split('\n')) { const t = l.trim(); if (!t || t.startsWith('#')) continue; const parts = t.split(/\s+/); const last = parts[parts.length - 1]; if (parts[0] && parts[0] !== '*' && !parts[0].startsWith('/')) s.add(parts[0]); else if (last.startsWith('/')) s.add(last); }
    envs = [...s]; if (RUN) renderRun();
    msg(envs.length ? `Ambienti trovati: ${envs.length}.` : 'Nessun ambiente conda trovato.');
  } catch (e) { msg('Non riesco a leggere gli ambienti conda: ' + (e.message || e)); }
}

/* ---------- Claude ---------- */
const noteHtml = n => {
  if (!n) return '';
  const li = a => Array.isArray(a) && a.length ? `<ul>${a.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : '';
  return `<div class="bnote">${n.sintesi ? `<p><b>${H(n.sintesi)}</b></p>` : ''}${n.input ? `<p class="small"><b>Input:</b> ${H(n.input)}</p>` : ''}${n.output ? `<p class="small"><b>Output:</b> ${H(n.output)}</p>` : ''}${n.passi ? `<p class="small"><b>Passaggi</b></p>${li(n.passi)}` : ''}${n.come ? `<p class="small"><b>Come si lancia:</b> ${H(n.come)}</p>` : ''}${n.concetti ? `<p class="small"><b>Concetti da sapere</b></p>${li(n.concetti)}` : ''}${n.attenzione ? `<p class="small"><b>Attenzione:</b> ${H(n.attenzione)}</p>` : ''}</div>`;
};
async function readText(p, max) { const t = await desk.fs.readFile(abs(p), 'utf8'); return t.length > max ? t.slice(0, max) + '\n…[troncato]' : t; }
async function explainScript(btn) {
  const R = RUN; if (!R) return; const box = $('sExp');
  await LAB.busy(btn, box, async () => {
    box.innerHTML = '<p class="mut">Claude legge lo script…</p>';
    const code = await readText(R.p, 14000);
    const r = await LAB.askJson(`Sei un tutor di bioinformatica per uno studente di neuroscienze. Spiega in italiano questo script (${LBADGE[R.k] || R.k}) del suo progetto, in modo che sappia cosa fa e come usarlo.\nPercorso: ${R.p}\n\n${code}\n\nRispondi solo con JSON: {"sintesi":"1-2 frasi","input":"file o dati che legge","output":"file o risultati che produce","passi":["passaggi principali, max 7"],"come":"come lanciarlo, con eventuali argomenti","concetti":["concetti o funzioni chiave da conoscere, max 5"],"attenzione":"un rischio o un errore tipico, se c'è"}`);
    st().notes[R.p] = r; save(); box.innerHTML = noteHtml(r);
  });
}
async function explainProj(btn, dir, readme) {
  const box = btn.closest('.bpb').querySelector('.bask');
  await LAB.busy(btn, box, async () => {
    box.innerHTML = '<p class="mut">Claude legge il progetto…</p>';
    const list = IDX.f.filter(x => x[1] && x[0].startsWith(dir + '/')).map(x => relTo(x[0], dir)).slice(0, 120).join('\n');
    const rd = readme ? await readText(readme, 6000) : '';
    const r = await LAB.askJson(`Sei un tutor di bioinformatica. Spiega in italiano a uno studente di neuroscienze questo progetto di analisi: obiettivo, ordine della pipeline, cosa produce.\nCartella: ${dir}\nScript:\n${list}\n${rd ? '\nREADME:\n' + rd : ''}\n\nRispondi solo con JSON: {"sintesi":"obiettivo in 1-2 frasi","input":"dati di partenza","output":"risultati finali","passi":["ordine degli script/passi, max 8"],"come":"come si lancia tutto","concetti":["metodi da conoscere, max 5"]}`);
    st().notes[dir] = r; save(); box.innerHTML = noteHtml(r);
  });
}
async function explainErr(btn) {
  const R = RUN; const box = $('rErr'); if (!R || !box) return;
  await LAB.busy(btn, box, async () => {
    box.innerHTML = '<p class="mut">Claude legge l\'errore…</p>';
    let code = ''; try { code = await readText(R.p, 8000); } catch (e) {}
    const r = await LAB.askJson(`Uno script di bioinformatica è fallito. Spiega in italiano, in modo semplice, la causa più probabile e come risolverla. Non proporre comandi che cancellano file.\nComando:\n${fullCmd()}\n\nUltime righe dell'output:\n${R.out.slice(-5000)}\n\nScript (inizio):\n${code}\n\nRispondi solo con JSON: {"sintesi":"causa in 1-2 frasi","passi":["cosa fare, in ordine, max 5"],"attenzione":"cosa evitare"}`);
    box.innerHTML = noteHtml(r);
  });
}

/* ---------- editor ---------- */
let exCur = null, pyo = null;
function gutter() { const n = $('eTa').value.split('\n').length; let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; $('eGut').textContent = s; }
function edKey(e) {
  const ta = e.target;
  if (e.key === 'Tab') {
    e.preventDefault(); const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
    if (s === en) { ta.setRangeText('    ', s, en, 'end'); }
    else { const ls = v.lastIndexOf('\n', s - 1) + 1, block = v.slice(ls, en); const nb = e.shiftKey ? block.replace(/^ {1,4}/gm, '') : block.replace(/^/gm, '    '); ta.setRangeText(nb, ls, en, 'select'); }
    ta.dispatchEvent(new Event('input'));
  } else if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
    const s = ta.selectionStart, v = ta.value, ls = v.lastIndexOf('\n', s - 1) + 1, ind = /^[ \t]*/.exec(v.slice(ls, s))[0], extra = /[:{(\[]\s*$/.test(v.slice(ls, s)) ? '    ' : '';
    e.preventDefault(); ta.setRangeText('\n' + ind + extra, s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input'));
  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); edRun(); }
}
function edInfo() {
  const l = $('eLang').value, i = $('eInfo'); if (!i) return;
  i.textContent = desk && desk.fs ? `Si esegue con ${Lg[l].run} sul tuo Mac. ⌘↩ per eseguire.` : l === 'py' ? 'Fuori dall\'app installata il Python gira nel browser (Pyodide). ⌘↩ per eseguire.' : 'R e Bash girano solo nell\'app installata sul Mac.';
}
function edOut(t, cls) { const o = $('eOut'); o.className = 'bout' + (cls ? ' ' + cls : ''); o.textContent = t; o.scrollTop = o.scrollHeight; }
async function tmpDir() { let t = '/tmp'; try { t = await desk.os.tmpdir(); } catch (e) {} const d = t.replace(/\/+$/, '') + '/piano-bio'; try { await desk.fs.mkdir(d, { recursive: true }); } catch (e) {} return d; }
async function execLocal(l, code, opt) {
  const d = opt.dir || await tmpDir();
  const f = d + '/' + (opt.name || 'codice') + '.' + Lg[l].ext;
  await desk.fs.writeFile(f, code, 'utf8');
  const sh = `export PATH="/opt/homebrew/bin:/usr/local/bin:/opt/anaconda3/condabin:$PATH"; ${opt.pre ? opt.pre + ' && ' : ''}${Lg[l].run} ${sq(f)}`;
  return await desk.childProcess.exec(`/bin/zsh -l -c ${sq(sh)}`, { cwd: opt.cwd || d, timeout: opt.timeout || 60000 });
}
async function pyodideRun(code) {
  if (!pyo) {
    edOut('Carico Python nel browser (la prima volta ci vuole qualche secondo)…');
    if (!window.loadPyodide) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js'; s.onload = ok; s.onerror = () => ko(new Error('Non riesco a scaricare Pyodide.')); document.head.appendChild(s); });
    pyo = await window.loadPyodide();
  }
  let out = '';
  pyo.setStdout({ batched: s => { out += s + '\n'; } }); pyo.setStderr({ batched: s => { out += s + '\n'; } });
  try { if (/\bimport (pandas|numpy)|from (pandas|numpy)/.test(code)) await pyo.loadPackagesFromImports(code); await pyo.runPythonAsync(code); return { stdout: out, stderr: '', code: 0 }; }
  catch (e) { return { stdout: out, stderr: String(e.message || e).split('\n').slice(-12).join('\n'), code: 1 }; }
}
async function runCode(l, code, opt) {
  await deskP;
  if (desk && desk.fs && await perm(true)) return execLocal(l, code, opt || {});
  if (l === 'py') return pyodideRun(code);
  throw new Error('R e Bash si eseguono solo nell\'app installata sul Mac.');
}
let lastRun = null;
async function edRun() {
  const l = $('eLang').value, code = $('eTa').value;
  edOut('In esecuzione…'); const t0 = Date.now();
  try {
    await deskP; let cwd = desk && desk.fs && fsOk ? abs(cfg().wd || root()) : undefined;
    if (cwd) { try { if (!await desk.fs.exists(cwd)) cwd = undefined; } catch (e) { cwd = undefined; } }
    const loc = desk && desk.fs && fsOk;
    const r = await runCode(l, code, { cwd: exCur ? undefined : cwd, dir: exCur && loc ? await exDirFor(exCur) : undefined, pre: exCur && exCur.pre && exCur.l === 'sh' ? exCur.pre : '' });
    lastRun = { code, out: (r.stdout || '') + (r.stderr ? '\n' + r.stderr : ''), rc: r.code };
    edOut(((r.stdout || '') + (r.stderr ? (r.stdout ? '\n' : '') + r.stderr : '')).replace(ANSI, '').trim() + `\n\n— ${r.code === 0 ? 'finito' : 'errore (codice ' + r.code + ')'} in ${fmtD(Date.now() - t0)}${r.truncated ? ' · output troncato' : ''}`, r.code === 0 ? '' : 'ko');
  } catch (e) { lastRun = { code, out: String(e.message || e), rc: 1 }; edOut(String(e.message || e), 'ko'); }
}
async function edSave(btn) {
  if (!await perm(true)) { edOut('Per salvare serve l\'app installata con l\'accesso ai file.', 'ko'); return; }
  const l = $('eLang').value, nm = ($('eName').value.trim() || (exCur ? exCur.id : 'script-' + new Date().toISOString().slice(0, 10))).replace(/[^\w.\-]+/g, '_').replace(/\.(py|R|r|sh)$/i, '');
  const dir = root() + '/20_Studio/training/app-esercizi', f = dir + '/' + nm + '.' + Lg[l].ext;
  try {
    await desk.fs.mkdir(abs(dir), { recursive: true });
    if (await desk.fs.exists(abs(f)) && btn.dataset.ok !== f) { btn.dataset.ok = f; btn.textContent = 'Sovrascrivi ' + nm + '.' + Lg[l].ext; edOut('Esiste già ' + f + '. Premi di nuovo per sostituirlo, o cambia il nome.'); return; }
    await desk.fs.writeFile(abs(f), $('eTa').value, 'utf8'); btn.dataset.ok = ''; btn.textContent = 'Salva come file';
    edOut('Salvato in ' + f);
  } catch (e) { edOut('Non riesco a salvare: ' + (e.message || e), 'ko'); }
}
async function edAsk(btn, q) {
  const box = $('eAsk'), l = $('eLang').value, code = $('eTa').value.slice(0, 12000);
  const task = { spiega: 'Spiega riga per riga, in modo semplice, cosa fa questo codice.', errore: 'Spiega perché il codice dà questo errore o questo risultato inatteso e come correggerlo. Mostra solo la parte da cambiare.', hint: 'Dai UN indizio che aiuti a risolvere l\'esercizio senza rivelare la soluzione.', migliora: 'Mostra come lo scriverebbe un bioinformatico esperto (idiomatico, leggibile) e spiega le differenze.' }[q];
  await LAB.busy(btn, box, async () => {
    box.innerHTML = '<p class="mut">Claude ci pensa…</p>';
    const r = await LAB.askJson(`Sei un tutor di programmazione per la bioinformatica. Lo studente studia neuroscienze. Rispondi in italiano.\n${task}\nLinguaggio: ${Lg[l].n}\n${exCur ? 'Esercizio: ' + exCur.t + ' — ' + exCur.d + '\n' : ''}Codice:\n${code}\n${lastRun && lastRun.code === $('eTa').value ? '\nUltimo output:\n' + lastRun.out.slice(-3000) : ''}\n\nRispondi solo con JSON: {"spiegazione":"testo, max 180 parole","codice":"codice suggerito o stringa vuota","concetto":"il concetto chiave da ricordare, 1 frase"}`);
    box.innerHTML = `<div class="bnote"><p>${H(r.spiegazione || '').replace(/\n/g, '<br>')}</p>${r.codice && q !== 'hint' ? `<pre class="bcmd">${H(r.codice)}</pre><button class="btn sm" type="button" data-b="euse">Metti nell'editor</button>` : ''}${r.concetto ? `<p class="small"><b>Da ricordare:</b> ${H(r.concetto)}</p>` : ''}</div>`;
    box.dataset.code = r.codice || '';
  });
}
async function openInEditor(p, k) {
  const l = k === 'r' || k === 'rmd' ? 'r' : k === 'sh' ? 'sh' : 'py';
  try { if (!await perm(true)) return; const t = await desk.fs.readFile(abs(p), 'utf8'); setTab('code'); exCur = null; $('eCheckB').hidden = true; $('eLang').value = l; $('eName').value = base(p).replace(/\.[^.]+$/, '') + '-prova'; $('eTa').value = t; gutter(); edInfo(); edOut(`Aperto ${p}. Le modifiche restano qui finché non salvi come file (in 20_Studio/training/app-esercizi, l'originale non si tocca).`); }
  catch (e) { msg('Non riesco ad aprire il file: ' + (e.message || e)); }
}

/* ---------- esercizi ---------- */
const allEx = () => D.EX.concat(st().custom);
function renderEx() {
  const box = $('xList'); if (!box) return;
  const lf = $('xLang').value, list = allEx().filter(x => !lf || x.l === lf), done = st().ex;
  $('xProg').textContent = `${list.filter(x => done[x.id]).length}/${list.length} risolti`;
  box.innerHTML = list.map(x => `<button type="button" class="xi${exCur && exCur.id === x.id ? ' on' : ''}" data-b="xopen" data-id="${H(x.id)}"><span class="lb l-${x.l}">${Lg[x.l].n}</span><b>${H(x.t)}</b><small>${'●'.repeat(x.lv)}${'○'.repeat(3 - x.lv)}${done[x.id] ? ' · ✓ risolto' : ''}${x.gen ? ' · creato da Claude' : ''}</small></button>`).join('');
}
async function exDirFor(x) { const d = (await tmpDir()) + '/' + x.id; try { await desk.fs.mkdir(d, { recursive: true }); } catch (e) {} return d; }
function exOpen(id) {
  const x = allEx().find(e => e.id === id); if (!x) return;
  exCur = x; $('eLang').value = x.l; $('eName').value = x.id; $('eCheckB').hidden = false;
  const saved = (st().ex[id] && st().ex[id].code) || (st().draft && st().draft[id]);
  $('eTa').value = saved || x.s; gutter(); edInfo();
  $('eAsk').innerHTML = `<div class="bnote"><p><b>${H(x.t)}</b></p><p>${H(x.d)}</p>${x.pre ? '<p class="small mut">I file di prova vengono creati nella cartella dell\'esercizio prima di eseguire il tuo codice.</p>' : ''}<button class="btn sm" type="button" data-b="xsol">Mostra la soluzione</button></div>`;
  edOut(''); renderEx(); $('eTa').focus();
}
async function exCheck() {
  const x = exCur; if (!x) return; const code = $('eTa').value; (st().draft = st().draft || {})[x.id] = code; save();
  edOut('Verifico…');
  try {
    let ok = false, r;
    await deskP; const local = desk && desk.fs && await perm(true);
    if (x.l === 'sh') {
      if (!local) throw new Error('Gli esercizi Bash si verificano nell\'app installata.');
      const d = await exDirFor(x);
      r = await execLocal('sh', code, { dir: d, pre: x.pre ? `cd ${sq(d)} && ${x.pre}` : '', name: 'soluzione' });
      ok = (r.stdout || '').trim().replace(/[ \t]+/g, ' ') === String(x.expect).trim().replace(/[ \t]+/g, ' ');
    } else {
      const full = code + '\n\n' + x.test + '\n';
      r = local ? await execLocal(x.l, full, { dir: await exDirFor(x), name: 'verifica' }) : await runCode(x.l, full);
      ok = /__OK__/.test(r.stdout || '');
    }
    const shown = ((r.stdout || '').replace(/__OK__\n?/g, '') + (r.stderr ? '\n' + r.stderr : '')).replace(ANSI, '').trim();
    lastRun = { code, out: shown, rc: ok ? 0 : 1 };
    if (ok) { st().ex[x.id] = { ok: true, d: new Date().toISOString().slice(0, 10), code }; save(); edOut('✓ Corretto! Tutte le verifiche passano.' + (shown ? '\n\n' + shown : ''), 'okk'); renderEx(); }
    else edOut('✗ Non ancora.' + (x.l === 'sh' ? `\nAtteso:\n${x.expect}\nOttenuto:\n${(r.stdout || '').trim()}` : '') + (shown && x.l !== 'sh' ? '\n\n' + shown : '') + (r.stderr && x.l === 'sh' ? '\n' + r.stderr : '') + '\n\nUsa «Dammi un indizio» se ti blocchi.', 'ko');
  } catch (e) { edOut(String(e.message || e), 'ko'); }
}
async function genEx(btn) {
  const l = $('gLang').value, lv = Number($('gLv').value), topic = $('gTopic').value.trim() || 'analisi di dati RNA-seq';
  await LAB.busy(btn, $('gMsg'), async () => {
    $('gMsg').textContent = 'Claude prepara l\'esercizio…';
    const spec = l === 'sh'
      ? '{"titolo":"…","testo":"consegna in italiano","starter":"# commento","pre":"comandi bash che creano i file di prova con printf, nella cartella corrente","expect":"output esatto atteso","soluzione":"comando"}'
      : `{"titolo":"…","testo":"consegna in italiano, con nome e firma della funzione","starter":"codice di partenza con la firma della funzione","test":"verifiche ${l === 'py' ? 'con assert' : 'con stopifnot'} che alla fine stampano esattamente __OK__ ${l === 'py' ? 'con print("__OK__")' : 'con cat("__OK__\\n")'}","soluzione":"codice completo"}`;
    const r = await LAB.askJson(`Crea un esercizio di programmazione ${Lg[l].n} per uno studente di neuroscienze che impara la bioinformatica. Argomento: ${topic}. Livello ${lv} su 3. Usa solo la libreria standard${l === 'r' ? ' di R base' : ''}, dati piccoli inventati dentro il test, nessun accesso a internet. La soluzione deve passare i test.\nRispondi solo con JSON: ${spec}`);
    if (!r.titolo || !r.starter) throw { msg: 'Risposta incompleta, riprova.' };
    const x = { id: 'gen-' + Date.now().toString(36), l, lv, t: r.titolo, d: r.testo || '', s: r.starter, test: r.test || '', pre: r.pre || '', expect: r.expect || '', sol: r.soluzione || '', gen: true };
    st().custom.unshift(x); st().custom.length = Math.min(st().custom.length, 40); save();
    $('gMsg').textContent = ''; $('xLang').value = ''; exOpen(x.id);
  });
}

/* ---------- documenti ---------- */
let dCwd = '';
function renderDocs() {
  const s = $('dShort'); if (!s) return;
  const sh = [['Dispense', '20_Studio/Dispense'], ['Libri', '20_Studio/Libri'], ['Appunti', '20_Studio/Appunti'], ['Esercitazioni', '20_Studio/training'], ['Progetti', '10_Progetti'], ['Inbox', '00_Inbox']];
  s.innerHTML = sh.map(([n, p]) => `<button class="btn sm${dCwd === root() + '/' + p ? ' pri' : ''}" type="button" data-b="dgo" data-p="${H(root() + '/' + p)}">${n}</button>`).join('');
  const q = $('dQ').value.trim().toLowerCase(), box = $('dList');
  if (!desk || !desk.fs) { box.innerHTML = noDesk(); return; }
  if (!fsOk) { box.innerHTML = askAccess(); return; }
  if (q) {
    if (!IDX) { box.innerHTML = '<p class="mut">Premi «Aggiorna l\'elenco» in Script e pipeline per indicizzare i documenti.</p>'; return; }
    const hits = IDX.f.filter(([p, k, x]) => (!k || k === 'ipynb' || k === 'rmd' || k === 'qmd') && DOC.has(x) && p.toLowerCase().includes(q)).slice(0, 200);
    $('dPath').textContent = `${hits.length} risultati`;
    box.innerHTML = hits.length ? hits.map(([p, , x]) => docRow(p, x, true)).join('') : '<p class="mut">Nessun documento corrisponde.</p>';
    return;
  }
  if (!dCwd) dCwd = root() + '/20_Studio';
  dList(dCwd);
}
async function dList(dir) {
  const box = $('dList'); $('dPath').innerHTML = `<button class="ib" type="button" data-b="dup" title="Cartella superiore" aria-label="Cartella superiore">↑</button> ${H(dir)}`;
  try {
    const ents = (await desk.fs.readdir(abs(dir))).filter(e => !e.name.startsWith('.')).sort((a, b) => (b.isDirectory - a.isDirectory) || a.name.localeCompare(b.name, 'it', { numeric: true }));
    dCwd = dir;
    box.innerHTML = ents.length ? ents.map(e => e.isDirectory ? `<div class="dr"><button type="button" class="bsn" data-b="dgo" data-p="${H(dir + '/' + e.name)}">📁 ${H(e.name)}</button></div>` : docRow(dir + '/' + e.name, extOf(e.name))).join('') : '<p class="mut">Cartella vuota.</p>';
  } catch (e) { box.innerHTML = `<p class="mut">Non riesco ad aprire ${H(dir)}: ${H(e.message || e)}</p>`; }
}
function docRow(p, x, full) {
  const k = SCRIPT[x];
  return `<div class="dr"><button type="button" class="bsn" data-b="view" data-p="${H(p)}">${k ? `<span class="lb l-${k}">${H(LBADGE[k])}</span> ` : `<span class="lb">${H((x || 'file').toUpperCase())}</span> `}${H(full ? relTo(p, root()) : base(p))}</button><span class="bsa">${k && k !== 'ipynb' ? `<button class="ib" type="button" data-b="edit" data-p="${H(p)}" data-k="${k}" title="Apri nell'editor" aria-label="Apri nell'editor">✎</button>` : ''}<button class="ib" type="button" data-b="finder" data-p="${H(p)}" title="Mostra nel Finder" aria-label="Mostra nel Finder">↗</button></span></div>`;
}

/* ---------- cardini ---------- */
let lL = 'py', lT = 'voc', quiz = null;
function renderLang() {
  $('lChips').innerHTML = Object.entries(Lg).map(([k, v]) => `<button class="btn sm${k === lL ? ' pri' : ''}" type="button" data-b="lsel" data-l="${k}">${H(v.n)}</button>`).join('');
  document.querySelectorAll('#lTabs button').forEach(b => b.classList.toggle('on', b.dataset.l === lT));
  const b = $('lBody'), voc = D.VOC[lL] || [], cards = st().cards;
  if (lT === 'voc') {
    const nAdd = voc.filter(v => cards[lL + ':' + v[0]]).length;
    b.innerHTML = `<div class="brow"><input id="lQ" type="search" placeholder="Cerca un termine" aria-label="Cerca un termine"><button class="btn sm" type="button" data-b="laddall">Aggiungi tutto il mazzo alle flashcard (${voc.length - nAdd})</button></div>
      <div class="vgrid" id="vGrid">${voc.map(v => vocCard(v)).join('')}</div>`;
    $('lQ').oninput = () => { const q = $('lQ').value.toLowerCase(); $('vGrid').innerHTML = voc.filter(v => (v[0] + v[1] + v[2]).toLowerCase().includes(q)).map(vocCard).join(''); };
  } else if (lT === 'cs') {
    b.innerHTML = (D.CS[lL] || []).map(([s, rows]) => `<div class="card cs"><h3>${H(s)}</h3>${rows.map(([c, n]) => `<div class="csr"><pre>${H(c)}</pre><span class="small mut">${H(n)}</span><button class="ib" type="button" data-b="cpy" data-c="${H(c)}" title="Copia" aria-label="Copia">⧉</button></div>`).join('')}</div>`).join('');
  } else if (lT === 'quiz') { if (!quiz || quiz.l !== lL) newQuiz(); quizHtml(); }
  else if (lT === 'ask') {
    b.innerHTML = `<div class="card"><p class="mut">Un concetto che non ti torna? Claude lo spiega con un esempio di bioinformatica.</p><div class="brow"><input id="lAskQ" placeholder="es. differenza tra lista e tupla, apply vs sapply, cosa fa 2>&1" aria-label="Concetto"><button class="btn pri" type="button" data-b="lask">Spiega</button></div><div id="lAskR" class="bask"></div></div>`;
    $('lAskQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); b.querySelector('[data-b=lask]').click(); } });
  }
}
function vocCard(v) {
  const k = lL + ':' + v[0], added = st().cards[k];
  return `<div class="vc"><b>${H(v[0])}</b><p>${H(v[1])}</p><pre>${H(v[2])}</pre><button class="btn sm" type="button" data-b="ladd" data-t="${H(v[0])}" ${added ? 'disabled' : ''}>${added ? '✓ Nelle flashcard' : '+ Flashcard'}</button></div>`;
}
function addVoc(v) {
  const k = lL + ':' + v[0]; if (st().cards[k] || !window.PIANO) return false;
  window.PIANO.addCard(`${Lg[lL].n} — what is "${v[0]}"?`, `${v[1]} Example: ${v[2]}`, 'bio', null);
  st().cards[k] = 1; return true;
}
function newQuiz() {
  const voc = D.VOC[lL] || []; const pool = voc.slice().sort(() => Math.random() - 0.5).slice(0, Math.min(8, voc.length));
  quiz = { l: lL, i: 0, ok: 0, q: pool.map((v, n) => { const others = voc.filter(o => o !== v).sort(() => Math.random() - 0.5).slice(0, 3); const mode = n % 2 ? 'ex' : 'def'; return { v, mode, opts: others.concat([v]).sort(() => Math.random() - 0.5).map(o => o[0]) }; }), ans: null };
}
function quizHtml() {
  const b = $('lBody'), Q = quiz; if (!Q.q.length) { b.innerHTML = '<p class="mut">Nessun termine.</p>'; return; }
  if (Q.i >= Q.q.length) {
    const best = st().quiz[lL] || 0; if (Q.ok > best) { st().quiz[lL] = Q.ok; save(); }
    b.innerHTML = `<div class="card"><h3>${Q.ok}/${Q.q.length}</h3><p class="mut">Record su ${H(Lg[lL].n)}: ${Math.max(best, Q.ok)}/${Q.q.length}. I termini sbagliati li trovi nel vocabolario: aggiungili alle flashcard per ripassarli.</p><button class="btn pri" type="button" data-b="qnew">Un altro giro</button></div>`; return;
  }
  const c = Q.q[Q.i];
  b.innerHTML = `<div class="card quiz"><p class="small mut">Domanda ${Q.i + 1} di ${Q.q.length} · ${Q.ok} giuste</p>
    <p class="qq">${c.mode === 'def' ? 'Quale termine corrisponde a questa definizione?' : 'Quale concetto mostra questo codice?'}</p>
    ${c.mode === 'def' ? `<p class="qd">${H(c.v[1])}</p>` : `<pre class="bcmd">${H(c.v[2])}</pre>`}
    <div class="qopts">${c.opts.map(o => `<button type="button" class="btn${Q.ans ? (o === c.v[0] ? ' qok' : o === Q.ans ? ' qko' : '') : ''}" data-b="qans" data-o="${H(o)}" ${Q.ans ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>
    ${Q.ans ? `<p class="small">${Q.ans === c.v[0] ? '✓ Giusto.' : '✗ Era <b>' + H(c.v[0]) + '</b>.'} ${H(c.mode === 'def' ? c.v[2] : c.v[1])}</p><button class="btn pri" type="button" data-b="qnext">Avanti</button>` : ''}</div>`;
}
async function langAsk(btn) {
  const q = $('lAskQ').value.trim(), box = $('lAskR'); if (!q) return;
  await LAB.busy(btn, box, async () => {
    box.innerHTML = '<p class="mut">Claude ci pensa…</p>';
    const r = await LAB.askJson(`Spiega in italiano a uno studente di neuroscienze che impara ${Lg[lL].n} per la bioinformatica: «${q}». Semplice e preciso, con un esempio breve su dati biologici.\nRispondi solo con JSON: {"spiegazione":"max 150 parole","esempio":"codice breve","errori":["errori tipici, max 3"],"termine":"termine tecnico in inglese","definizione":"definizione in inglese, max 25 parole"}`);
    box.innerHTML = `<div class="bnote"><p>${H(r.spiegazione || '')}</p>${r.esempio ? `<pre class="bcmd">${H(r.esempio)}</pre>` : ''}${r.errori && r.errori.length ? `<p class="small"><b>Errori tipici</b></p><ul>${r.errori.map(e => `<li>${H(e)}</li>`).join('')}</ul>` : ''}${r.termine && r.definizione ? `<button class="btn sm" type="button" data-b="laddc">+ Flashcard: ${H(r.termine)}</button>` : ''}</div>`;
    box.dataset.card = JSON.stringify([r.termine, r.definizione, r.esempio || '']);
  });
}

/* ---------- terminale ---------- */
let pty = null, term = null, fit = null, ro = null;
function termInfo() { const t = $('tInfo'); if (t) t.textContent = pty ? 'Terminale aperto.' : desk && desk.pty ? 'Apre la tua shell nella cartella ' + root() + '.' : 'Il terminale funziona nell\'app installata sul Mac.'; }
const css = h => new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; l.onload = ok; l.onerror = ok; document.head.appendChild(l); });
const js = s => new Promise((ok, ko) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => ko(new Error('Non riesco a scaricare ' + s)); document.head.appendChild(e); });
async function termStart(dir) {
  if (pty) { if (dir) pty.write(`cd ${sq(abs(dir))}\r`); return; }
  if (!await perm(true) || !desk.pty) { $('tInfo').textContent = (window.claude && window.claude.local ? 'Il terminale integrato non c\'è nella versione locale: apri il terminale del computer nella cartella del progetto.' : 'Il terminale funziona nell\'app installata, con l\'accesso concesso.'); return; }
  $('tInfo').textContent = 'Apro…';
  try {
    if (!window.Terminal) { await css('https://cdn.jsdelivr.net/npm/@xterm/xterm@5.5.0/css/xterm.min.css'); await js('https://cdn.jsdelivr.net/npm/@xterm/xterm@5.5.0/lib/xterm.min.js'); await js('https://cdn.jsdelivr.net/npm/@xterm/addon-fit@0.10.0/lib/addon-fit.min.js'); }
    const box = $('tBox'); box.innerHTML = '';
    term = new window.Terminal({ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 13, cursorBlink: true, theme: { background: '#0f1420', foreground: '#e6e6f0' } });
    fit = new window.FitAddon.FitAddon(); term.loadAddon(fit); term.open(box); fit.fit();
    pty = desk.pty.spawn(undefined, [], { cols: term.cols, rows: term.rows, cwd: abs(dir || root()) });
    pty.onData(d => term.write(d)); pty.onExit(() => { term && term.write('\r\n[terminale chiuso]\r\n'); pty = null; termInfo(); }); pty.onError(e => { $('tInfo').textContent = 'Errore: ' + (e.message || e); pty = null; });
    term.onData(d => pty && pty.write(d));
    ro = new ResizeObserver(() => { try { fit.fit(); pty && pty.resize(term.cols, term.rows); } catch (e) {} }); ro.observe(box);
    term.focus(); termInfo();
  } catch (e) { $('tInfo').textContent = String(e.message || e); }
}
function termStop() { if (pty) { pty.kill().catch(() => {}); pty = null; } if (ro) { ro.disconnect(); ro = null; } if (term) { term.dispose(); term = null; } $('tBox').innerHTML = ''; termInfo(); }

/* ---------- configurazione ---------- */
function renderCfg() {
  const c = $('bCfg'); c.hidden = !c.hidden; if (c.hidden) return;
  c.innerHTML = `<h3>Cartelle</h3>
    <label class="small" for="cRoot">Cartella principale</label><input id="cRoot" value="${H(root())}">
    <label class="small" for="cSubs">Sottocartelle da leggere (separate da virgola)</label><input id="cSubs" value="${H(subs().join(', '))}">
    <label class="small" for="cSkip">Cartelle da saltare (ambienti, librerie, archivi)</label><input id="cSkip" value="${H([...skip()].join(', '))}">
    <label class="small" for="cWd">Cartella di lavoro dell'editor</label><input id="cWd" value="${H(cfg().wd || root())}">
    <div class="brow"><button class="btn pri" type="button" data-b="cfgsave">Salva e rileggi</button><button class="btn" type="button" data-b="cfgreset">Ripristina</button></div>`;
}
function cfgSave(reset) {
  const c = cfg();
  if (reset) { delete c.root; delete c.subs; delete c.skip; delete c.wd; }
  else {
    c.root = $('cRoot').value.trim() || ROOT0;
    c.subs = $('cSubs').value.split(',').map(s => s.trim()).filter(Boolean);
    c.skip = $('cSkip').value.split(',').map(s => s.trim()).filter(Boolean);
    c.wd = $('cWd').value.trim();
  }
  save(); $('bCfg').hidden = true; IDX = null; scan();
}

/* ---------- click ---------- */
async function onClick(e) {
  const t = e.target.closest('[data-b], #bTabs .tab, #lTabs button'); if (!t) return;
  if (t.matches('#bTabs .tab')) return setTab(t.dataset.t);
  if (t.matches('#lTabs button')) { lT = t.dataset.l; return renderLang(); }
  const b = t.dataset.b, p = t.dataset.p;
  const V = window.GUIDA;
  switch (b) {
    case 'grant': if (await perm(true)) { renderLib(); if (tab === 'docs') renderDocs(); } else msg('Accesso non concesso. Puoi cambiarlo dai permessi dell\'app.'); break;
    case 'scan': scan(); break;
    case 'cfg': renderCfg(); break;
    case 'cfgsave': cfgSave(false); break;
    case 'cfgreset': cfgSave(true); break;
    case 'ptog': open[t.dataset.k] = !open[t.dataset.k]; renderLib(); break;
    case 'pick': pick(p, t.dataset.k, t.dataset.d); break;
    case 'hpick': { const r = st().runs[Number(t.dataset.i)]; if (r) { await pick(r.p, r.k, r.pdir || projOf(r.p).dir); RUN.out = r.tail || ''; RUN.state = 'done'; RUN.code = r.code; RUN.dt = r.dt; renderRun(); } break; }
    case 'run': run(); break;
    case 'stop': if (child) child.kill('SIGTERM').catch(() => {}); break;
    case 'envs': loadEnvs(); break;
    case 'copy': try { await navigator.clipboard.writeText(fullCmd()); t.textContent = 'Copiato'; } catch (er) {} break;
    case 'view': if (V && V.viewFile) V.viewFile(abs(p)); break;
    case 'finder': if (desk && desk.shell) desk.shell.showItemInFolder(abs(p)).catch(er => msg(String(er.message || er))); break;
    case 'edit': openInEditor(p, t.dataset.k); break;
    case 'sexp': explainScript(t); break;
    case 'pexp': explainProj(t, p, t.dataset.r); break;
    case 'rerr': explainErr(t); break;
    case 'tproj': setTab('term'); termStart(p); break;
    case 'erun': edRun(); break;
    case 'echeck': exCheck(); break;
    case 'esave': edSave(t); break;
    case 'eask': edAsk(t, t.dataset.q); break;
    case 'euse': { const c = $('eAsk').dataset.code; if (c) { $('eTa').value = c; gutter(); $('eTa').dispatchEvent(new Event('input')); } break; }
    case 'xopen': exOpen(t.dataset.id); break;
    case 'xsol': if (exCur) { $('eAsk').insertAdjacentHTML('beforeend', `<div class="bnote"><p class="small"><b>Soluzione</b> (prova prima da solo: la verifica è il momento in cui si impara)</p><pre class="bcmd">${H(exCur.sol || '')}</pre></div>`); t.remove(); } break;
    case 'gen': genEx(t); break;
    case 'dgo': $('dQ').value = ''; dList(p); renderDocs(); break;
    case 'dup': dList(dirOf(dCwd)); break;
    case 'lsel': lL = t.dataset.l; quiz = null; renderLang(); break;
    case 'ladd': { const v = (D.VOC[lL] || []).find(x => x[0] === t.dataset.t); if (v && addVoc(v)) { save(); t.disabled = true; t.textContent = '✓ Nelle flashcard'; } break; }
    case 'laddall': { let n = 0; for (const v of D.VOC[lL] || []) if (addVoc(v)) n++; save(); renderLang(); msgL(n ? `${n} carte aggiunte alle flashcard (mazzo Bioinformatica).` : 'Erano già tutte nelle flashcard.'); break; }
    case 'laddc': { try { const [tm, df, ex] = JSON.parse($('lAskR').dataset.card || '[]'); if (tm && window.PIANO) { window.PIANO.addCard(`${Lg[lL].n} — what is "${tm}"?`, `${df}${ex ? ' Example: ' + ex : ''}`, 'bio', null); t.disabled = true; t.textContent = '✓ Aggiunta'; } } catch (er) {} break; }
    case 'cpy': try { await navigator.clipboard.writeText(t.dataset.c); t.textContent = '✓'; setTimeout(() => { t.textContent = '⧉'; }, 1200); } catch (er) {} break;
    case 'qans': quiz.ans = t.dataset.o; if (quiz.ans === quiz.q[quiz.i].v[0]) quiz.ok++; quizHtml(); break;
    case 'qnext': quiz.i++; quiz.ans = null; quizHtml(); break;
    case 'qnew': newQuiz(); quizHtml(); break;
    case 'lask': langAsk(t); break;
    case 'tstart': termStart(); break;
    case 'tstop': termStop(); break;
  }
}
const msgL = t => { const b = $('lBody'); if (b) b.insertAdjacentHTML('afterbegin', `<p class="msg">${H(t)}</p>`); };

LAB.inits = LAB.inits || {};
LAB.show_bio = () => { mount(); setTab(tab); };
window.BIO = { mount, setTab, scan, root };
if (/^#(bio|analisi)$/.test(location.hash)) LAB.show_bio();
})();
