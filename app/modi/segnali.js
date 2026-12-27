/* «Segnali del cervello e del corpo» (gruppo Impara del menu): psicofisiologia da provare.
   1. Ritmi EEG: scegli uno stato e guarda l'onda e quanto pesa ogni banda.
   2. Potenziali evocati: un esperimento oddball in cui la P300 emerge facendo la media delle prove.
   3. Componenti: P300, N400, ERN e potenziale di prontezza, con dove nascono e come si ottengono.
   4. Segnali del corpo: trasalimento, conduttanza cutanea, cuore e vago (tavole e Connettoma della mente).
   Le onde sono simulate per far capire il principio: lo dice anche la pagina.
   Attiva solo se esiste la vista v-segnali (la crea il pacchetto con «pagine» o l'index). */
(function () {
const L = window.LAB;
if (!L) return;
const $ = id => document.getElementById(id);
const H = L.H || (v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'));
const S = L.store ? L.store('lab/segnali', () => ({ stato: 'chiusi', comp: 'p300', fc: false })) : { data: { stato: 'chiusi', comp: 'p300', fc: false }, save() {} };

/* generatore pseudo-casuale con seme: stesse onde a ogni apertura */
function rng(seed) { let x = seed >>> 0 || 1; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
const gauss = r => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return u - 3; };

/* ---------- 1. ritmi EEG ---------- */
const BANDE = [
  ['delta', 'Delta', '1-4 Hz', 2.5, '#4263eb', 'Sonno profondo; nella veglia dell\'adulto fa pensare a lesioni, tumori o anestesia.'],
  ['theta', 'Theta', '4-8 Hz', 6, '#7048e8', 'Sonnolenza e sonno leggero; anche durante compiti di attenzione e memoria (reti dell\'ippocampo).'],
  ['alfa', 'Alfa', '8-13 Hz', 10, '#2f9e44', 'Veglia rilassata a occhi chiusi, soprattutto sulla parte posteriore della testa: si blocca aprendo gli occhi o concentrandosi (Berger).'],
  ['beta', 'Beta', '13-30 Hz', 20, '#e67700', 'Veglia attiva, attenzione, compiti motori.'],
  ['gamma', 'Gamma', 'oltre 30 Hz', 40, '#e03131', 'Percezione, legame tra caratteristiche di un oggetto, memoria; facile da confondere con l\'attività dei muscoli.']
];
const STATI = {
  chiusi: { t: 'Veglia rilassata, occhi chiusi', a: { delta: 0.1, theta: 0.15, alfa: 1, beta: 0.2, gamma: 0.05 }, d: 'Domina l\'alfa, regolare e ampio, sulle regioni posteriori.' },
  aperti: { t: 'Occhi aperti, attenzione', a: { delta: 0.08, theta: 0.12, alfa: 0.22, beta: 0.55, gamma: 0.18 }, d: 'Aprendo gli occhi l\'alfa si riduce (blocco dell\'alfa) e prevale un\'attività rapida e di piccola ampiezza: si dice che l\'EEG si «desincronizza».' },
  n1: { t: 'Sonnolenza (stadio N1)', a: { delta: 0.2, theta: 0.8, alfa: 0.25, beta: 0.1, gamma: 0.02 }, d: 'L\'alfa scompare e compare il theta.' },
  n2: { t: 'Sonno leggero (stadio N2)', a: { delta: 0.35, theta: 0.6, alfa: 0.1, beta: 0.05, gamma: 0.02 }, fusi: 1, d: 'Theta con i fusi del sonno (brevi raffiche intorno a 12-14 Hz) e i complessi K.' },
  n3: { t: 'Sonno profondo (stadio N3)', a: { delta: 2.2, theta: 0.3, alfa: 0.05, beta: 0.03, gamma: 0.01 }, d: 'Onde delta lente e ampie: i neuroni del talamo e della corteccia scaricano insieme (Steriade, 1993).' },
  rem: { t: 'Sonno REM', a: { delta: 0.15, theta: 0.45, alfa: 0.15, beta: 0.35, gamma: 0.1 }, d: 'EEG rapido e di bassa ampiezza, simile alla veglia, con movimenti rapidi degli occhi e muscoli rilassati.' }
};
const fsEEG = 250, durEEG = 2;
function eegPath(st, t0) {
  const r = rng(7 + Math.floor(t0 * 10)), A = STATI[st].a, N = fsEEG * durEEG, pts = [];
  const fase = BANDE.map((b, i) => [0.3 * i + 0.7, 1.3 * i + 0.2, 2.1 * i + 1.1]);
  for (let i = 0; i <= N; i++) {
    const t = i / fsEEG + t0; let v = 0;
    BANDE.forEach(([k, , , f], j) => { const a = A[k] || 0; v += a * (Math.sin(2 * Math.PI * f * t + fase[j][0]) + 0.5 * Math.sin(2 * Math.PI * f * 1.13 * t + fase[j][1]) + 0.35 * Math.sin(2 * Math.PI * f * 0.87 * t + fase[j][2])); });
    if (STATI[st].fusi) { const c = (t % 2.6) - 1.3; if (Math.abs(c) < 0.45) v += 0.9 * Math.cos(Math.PI * c / 0.9) * Math.sin(2 * Math.PI * 13 * t); const k = (t % 3.4) - 2.6; if (k > 0 && k < 0.6) v += -3 * Math.sin(Math.PI * k / 0.6) * Math.exp(-k * 2); }
    v += 0.12 * gauss(r);
    pts.push(v);
  }
  const sc = st === 'n3' ? 16 : 26;
  return pts.map((v, i) => `${i ? 'L' : 'M'}${(i / N * 1000).toFixed(1)} ${(90 - v * sc).toFixed(1)}`).join('');
}

/* ---------- 2. oddball ---------- */
const NS = 100, MS = 8; /* 100 campioni da 8 ms: da 0 a 800 ms dopo lo stimolo */
const ERPc = { s: [], r: [], ns: 0, nr: 0, last: null, rare: false };
const g = (t, m, s) => Math.exp(-((t - m) ** 2) / (2 * s * s));
function prova(rare, r) {
  const ph = r() * Math.PI * 2, y = [];
  for (let i = 0; i < NS; i++) {
    const t = i * MS;
    let v = -4 * g(t, 100, 18) + 3 * g(t, 190, 30) + (rare ? 13 * g(t, 360, 70) : 1.2 * g(t, 330, 60));
    v += 8 * Math.sin(2 * Math.PI * 10 * t / 1000 + ph) + 4.5 * gauss(r);
    y.push(v);
  }
  return y;
}
let rnd = rng(42);
function aggiungi(n) {
  for (let k = 0; k < n; k++) {
    const rare = rnd() < 0.2, y = prova(rare, rnd), arr = rare ? 'r' : 's';
    if (!ERPc[arr].length) ERPc[arr] = new Array(NS).fill(0);
    y.forEach((v, i) => { ERPc[arr][i] += v; });
    if (rare) ERPc.nr++; else ERPc.ns++;
    ERPc.last = y; ERPc.rare = rare;
  }
}
const yE = v => (150 - v * 5).toFixed(1), xE = i => (60 + i * 9).toFixed(1);
const linea = y => y.map((v, i) => `${i ? 'L' : 'M'}${xE(i)} ${yE(v)}`).join('');
function erpSvg() {
  const media = (a, n) => n ? linea(a.map(v => v / n)) : '';
  let s = `<path d="M60 150H960" stroke="#868e96"/><path d="M60 40V260" stroke="#868e96"/>`;
  for (const ms of [0, 200, 400, 600, 800]) s += `<path d="M${60 + ms / MS * 9} 150v6" stroke="#868e96"/><text x="${60 + ms / MS * 9}" y="276" text-anchor="middle" class="sg-t">${ms} ms</text>`;
  s += `<text x="54" y="48" text-anchor="end" class="sg-t">+</text><text x="54" y="262" text-anchor="end" class="sg-t">−</text>`;
  if (ERPc.last) s += `<path d="${linea(ERPc.last)}" stroke="#adb5bd" stroke-width="1.2" fill="none"/>`;
  if (ERPc.ns) s += `<path d="${media(ERPc.s, ERPc.ns)}" stroke="#1971c2" stroke-width="2.6" fill="none"/>`;
  if (ERPc.nr) s += `<path d="${media(ERPc.r, ERPc.nr)}" stroke="#e03131" stroke-width="2.6" fill="none"/>`;
  return s;
}

/* ---------- 3. componenti ---------- */
const COMP = {
  p300: { t: 'P300', quando: 'Circa 300 ms o più dopo lo stimolo (positiva)', dove: 'Massima sulla parte parietale (P3b); una variante frontale (P3a) per le novità.', come: 'Paradigma oddball: tra tanti stimoli uguali ne compare ogni tanto uno raro da contare.', cosa: 'Aggiornamento della rappresentazione del contesto: più è raro e importante lo stimolo, più è ampia; la latenza cresce con la difficoltà di classificarlo.', fonte: 'Sutton 1965 (scoperta); Polich 2007 (P3a e P3b)', sys: 'cs_fp', onda: t => 8 * g(t, 340, 70) - 2 * g(t, 100, 18), asse: 'stimolo' },
  n400: { t: 'N400', quando: 'Circa 400 ms dopo una parola (negativa)', dove: 'Centro-parietale, con generatori nel lobo temporale.', come: 'Frasi che finiscono con una parola inattesa: «spalmò il pane caldo con i calzini».', cosa: 'Elaborazione del significato: più la parola è inattesa nel contesto, più la N400 è ampia. La sua latenza resta quasi costante.', fonte: 'Kutas e Hillyard 1980; Kutas e Federmeier 2011', sys: '', onda: t => -7 * g(t, 400, 70) + 2 * g(t, 190, 30), asse: 'parola' },
  ern: { t: 'ERN (negatività legata all\'errore)', quando: 'Subito dopo una risposta sbagliata, entro circa 100 ms (negativa)', dove: 'Fronto-centrale; il generatore stimato è nel cingolo anteriore.', come: 'Compiti a scelta rapida (per esempio con distrattori), facendo la media agganciata alla risposta e non allo stimolo.', cosa: 'Monitoraggio dell\'azione: segnala l\'errore o il conflitto tra risposte. Seguita dalla positività dell\'errore (Pe).', fonte: 'Falkenstein 1991; van Veen e Carter 2002', sys: 'cs_sal', onda: t => -8 * g(t, 60, 30) + 5 * g(t, 280, 80), asse: 'risposta sbagliata' },
  rp: { t: 'Potenziale di prontezza', quando: 'Inizia circa un secondo o più prima di un movimento volontario (negativo, sale lentamente)', dove: 'Area motoria supplementare e corteccia motoria, sopra il vertice.', come: 'Movimenti volontari ripetuti (per esempio premere un tasto quando si vuole), facendo la media prima del movimento.', cosa: 'Preparazione del movimento. Ha la sua parte finale più ampia sul lato opposto alla mano che si muove.', fonte: 'Kornhuber e Deecke 1965 (Bereitschaftspotential)', sys: '', onda: t => (t < 800 ? -7 * Math.pow(t / 800, 2.2) : -7 * Math.exp(-(t - 800) / 120)), asse: 'movimento' }
};
function compSvg(k) {
  const c = COMP[k], y = [];
  const t0 = k === 'rp' ? -800 : 0, t1 = k === 'rp' ? 300 : 800;
  for (let i = 0; i <= 110; i++) { const t = t0 + (t1 - t0) * i / 110; y.push(c.onda(k === 'rp' ? t + 800 : t)); }
  const x = i => 60 + i * 900 / 110, zero = 60 + (0 - t0) / (t1 - t0) * 900;
  let s = `<path d="M60 130H960" stroke="#868e96"/><path d="M${zero} 30V230" stroke="#e03131" stroke-dasharray="5 4"/><text x="${zero + 6}" y="44" class="sg-t">${H(c.asse)}</text>`;
  for (let ms = t0; ms <= t1; ms += 200) s += `<text x="${60 + (ms - t0) / (t1 - t0) * 900}" y="252" text-anchor="middle" class="sg-t">${ms} ms</text>`;
  s += `<path d="${y.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${(130 - v * 10).toFixed(1)}`).join('')}" stroke="#6741d9" stroke-width="2.8" fill="none"/>`;
  return s;
}

/* ---------- fonti ---------- */
const FONTI = [
  ['Ritmi dell\'EEG dal talamo e dalla corteccia; il sonno profondo sincronizza i neuroni', 'uomo', 'Steriade, McCormick e Sejnowski 1993 (revisione su studi in animali e uomo)', '8235588'],
  ['Scoperta della P300', 'uomo', 'Sutton, Braren, Zubin e John 1965', '5852977'],
  ['P3a e P3b', 'uomo', 'Polich 2007, revisione', '17573239'],
  ['Scoperta della N400', 'uomo', 'Kutas e Hillyard 1980', '7350657'],
  ['Trent\'anni di N400', 'uomo', 'Kutas e Federmeier 2011, revisione', '20809790'],
  ['Prima descrizione dell\'ERN', 'uomo', 'Falkenstein, Hohnsbein, Hoormann e Blanke 1991', '1712280'],
  ['ERN generata nel cingolo anteriore', 'uomo', 'van Veen e Carter 2002 (localizzazione delle sorgenti)', '12126500'],
  ['Potenziale di prontezza', 'uomo', 'Kornhuber e Deecke 1965', '14341490'],
  ['Circuito del trasalimento nel tronco encefalico', 'ratto', 'Koch 1999, revisione', '10463792'],
  ['L\'amigdala serve al trasalimento potenziato dalla paura', 'ratto', 'Hitchcock e Davis 1986', '3954873'],
  ['Trasalimento ed emozioni', 'uomo', 'Lang, Bradley e Cuthbert 1990', '2200076'],
  ['Trasalimento e conduttanza nel condizionamento', 'uomo', 'Hamm, Greenwald, Bradley e Lang 1993', '8408958'],
  ['Lesione dell\'amigdala destra e trasalimento', 'uomo', 'Angrilli et al. 1996, caso clinico', '9010003'],
  ['Aree del cervello e conduttanza cutanea', 'uomo', 'Critchley et al. 2000, risonanza funzionale', '10751455'],
  ['Variabilità cardiaca e prefrontale', 'uomo', 'Thayer et al. 2009, correlazioni', '19424767'],
  ['Valori tipici di conduttanza, ritmi e metodi', 'manuale', 'Cacioppo, Tassinary e Berntson (a cura di), Handbook of Psychophysiology, 3ª ed., Cambridge 2007']
];
const SP = { uomo: 'Uomo', ratto: 'Ratto', manuale: 'Manuale' };

/* ---------- pagina ---------- */
let timer = null;
const stopAnim = () => { if (timer) { clearInterval(timer); timer = null; } };
function render() {
  const el = $('v-segnali'); if (!el) return;
  stopAnim();
  const hasAtl = !!(window.ATLAS && window.ATLAS.PL && window.ATLAS.PL.some(p => p.id === 'p3'));
  const hasTav = id => !!(window.MECT && window.MECT.F && window.MECT.F[id]);
  const st = STATI[S.data.stato] ? S.data.stato : 'chiusi';
  const ck = COMP[S.data.comp] ? S.data.comp : 'p300';
  el.innerHTML = `<header class="band top"><div class="wrap"><p class="eyebrow">Psicofisiologia</p><h1>Segnali del cervello e del corpo</h1>
    <p class="sub">Come si vede dall'esterno quello che fanno i circuiti: ritmi dell'EEG, potenziali evocati, trasalimento, sudore e battito. Le onde sono simulate per mostrare il principio, non sono registrazioni.</p></div></header>
    <section class="band"><div class="wrap">
      <section class="card sg-box"><h2>1. I ritmi dell'EEG</h2>
        <p class="mut">L'EEG registra dal cuoio capelluto la somma dei potenziali postsinaptici di molti neuroni piramidali della corteccia che lavorano insieme; il ritmo lo danno soprattutto i circuiti tra talamo e corteccia.</p>
        <div class="pills sg-st" role="group" aria-label="Stato">${Object.entries(STATI).map(([k, v]) => `<button class="pill" type="button" data-eeg="${k}" aria-pressed="${k === st}">${H(v.t)}</button>`).join('')}</div>
        <svg class="sg-eeg" id="sgEeg" viewBox="0 0 1000 180" preserveAspectRatio="none" role="img" aria-label="Traccia EEG simulata"><path id="sgEegP" d="${eegPath(st, 0)}" stroke="#1f1a15" stroke-width="1.4" fill="none"/></svg>
        <div class="row"><button class="btn sm" type="button" id="sgPlay">▶ Fai scorrere</button><span class="small mut">2 secondi di traccia simulata</span></div>
        <p id="sgStD"><b>${H(STATI[st].t)}.</b> ${H(STATI[st].d)}</p>
        <div class="sg-bars" id="sgBars">${barre(st)}</div>
      </section>
      <section class="card sg-box"><h2>2. Far emergere un potenziale evocato</h2>
        <p class="mut">Esperimento oddball: ascolti molti toni uguali (80%) e ogni tanto uno diverso (20%) da contare. In una prova sola la risposta del cervello è nascosta nel rumore (alfa, muscoli, attività di fondo). Facendo la media di molte prove agganciate allo stimolo il rumore si cancella: si riduce come 1/√N, quindi con 100 prove scende a un decimo.</p>
        <div class="row"><button class="btn sm pri" type="button" data-erp="1">1 prova</button><button class="btn sm" type="button" data-erp="10">10 prove</button><button class="btn sm" type="button" data-erp="100">100 prove</button><button class="btn sm" type="button" data-erp="0">Ricomincia</button></div>
        <svg class="sg-erp" id="sgErp" viewBox="0 0 1000 290" role="img" aria-label="Media dei potenziali evocati">${erpSvg()}</svg>
        <div class="sg-leg"><span><i style="background:#adb5bd"></i>ultima prova</span><span><i style="background:#1971c2"></i>media dei toni frequenti</span><span><i style="background:#e03131"></i>media dei toni rari</span></div>
        <p id="sgErpT" aria-live="polite">${erpTesto()}</p>
      </section>
      <section class="card sg-box"><h2>3. Le componenti da sapere</h2>
        <div class="pills" role="tablist" aria-label="Componente">${Object.entries(COMP).map(([k, c]) => `<button class="pill" type="button" role="tab" data-comp="${k}" aria-selected="${k === ck}" aria-pressed="${k === ck}">${H(c.t.split(' (')[0])}</button>`).join('')}</div>
        <svg class="sg-comp" id="sgComp" viewBox="0 0 1000 260" role="img" aria-label="Forma ideale della componente">${compSvg(ck)}</svg>
        <p class="small mut">Positivo in alto. In molti libri gli ERP sono disegnati con il negativo in alto: controlla sempre l'asse.</p>
        <div id="sgCompT">${compTesto(ck, hasAtl)}</div>
      </section>
      <section class="card sg-box"><h2>4. Segnali del corpo</h2>
        <p class="mut">Il sistema nervoso autonomo e i riflessi portano fuori le emozioni: si misurano con elettrodi sulla pelle, senza entrare nel cervello.</p>
        <div class="sg-body">${[
          ['startle', 'Trasalimento', 'Ammiccamento a un rumore improvviso: più forte con la paura, più debole con le cose piacevoli. Misura la valenza.', 'cs_startle'],
          ['eda', 'Conduttanza cutanea', 'Sudore delle mani: risposta 1-3 s dopo lo stimolo, 0,1-1 µS. Misura l\'attivazione.', 'cs_eda'],
          ['vago', 'Cuore e vago', 'Frequenza e variabilità del battito: il freno vagale e l\'acceleratore simpatico.', 'cs_vago']
        ].map(([t, n, d, k]) => `<article class="sg-card"><h3>${H(n)}</h3><p>${H(d)}</p><div class="row">${hasTav(t) ? `<button class="btn sm pri" type="button" data-tav="${t}">Tavola illustrata</button>` : ''}${hasAtl ? `<button class="btn sm" type="button" data-atl="${k}">Nel Connettoma della mente</button>` : ''}</div></article>`).join('')}</div>
      </section>
      <section class="card sg-box"><h2>Verifica</h2><div id="sgQuiz">${quizHtml()}</div>
        <div class="row" style="margin-top:12px">${window.PIANO && window.PIANO.addCard ? `<button class="btn" type="button" id="sgFc"${S.data.fc ? ' disabled' : ''}>${S.data.fc ? 'Flashcard create' : 'Crea le flashcard di questa pagina'}</button>` : ''}</div>
        <details class="sv-prove"><summary>Da dove vengono questi dati: su chi sono stati studiati e le fonti</summary><ul>${FONTI.map(([t, sp, src, pm]) => `<li><span class="ev ev-${sp}">${H(SP[sp])}</span> ${H(t)}. <span class="mut">${pm ? `<a href="https://pubmed.ncbi.nlm.nih.gov/${pm}/" target="_blank" rel="noopener">${H(src)}</a>` : H(src)}</span></li>`).join('')}</ul></details>
      </section>
    </div></section>`;
  wire(el);
}
function barre(st) {
  const A = STATI[st].a, max = Math.max(...BANDE.map(([k]) => (A[k] || 0) ** 2));
  return BANDE.map(([k, n, f, , c, d]) => { const p = (A[k] || 0) ** 2 / max; return `<div class="sg-bar" title="${H(d)}"><span class="sg-bn"><b>${H(n)}</b> ${H(f)}</span><span class="sg-bt"><i style="width:${Math.max(2, p * 100).toFixed(0)}%;background:${c}"></i></span><span class="small mut">${H(d)}</span></div>`; }).join('');
}
function erpTesto() {
  const n = ERPc.ns + ERPc.nr;
  if (!n) return 'Premi «1 prova»: vedrai una sola registrazione, piena di rumore.';
  if (ERPc.nr < 5) return `${n} prove (${ERPc.nr} rare): la media è ancora rumorosa, non si vede quasi niente.`;
  if (ERPc.nr < 12) return `${n} prove (${ERPc.nr} rare): nella media dei toni rari comincia a vedersi un\'onda positiva verso i 300-400 ms.`;
  return `${n} prove (${ERPc.nr} rare): la media dei toni rari mostra chiaramente la P300, che manca quasi del tutto in quella dei toni frequenti. Prima si vedono anche le piccole onde N1 e P2, uguali per tutti i toni.`;
}
function compTesto(k, hasAtl) {
  const c = COMP[k];
  return `<dl class="sg-dl"><dt>Quando</dt><dd>${H(c.quando)}</dd><dt>Dove</dt><dd>${H(c.dove)}</dd><dt>Come si ottiene</dt><dd>${H(c.come)}</dd><dt>Che cosa riflette</dt><dd>${H(c.cosa)}</dd><dt>Fonti</dt><dd class="mut">${H(c.fonte)}</dd></dl>${c.sys && hasAtl ? `<button class="btn sm" type="button" data-atl="${c.sys}">Il circuito nel Connettoma della mente</button>` : ''}`;
}
const QUIZ = [
  { q: 'Quale ritmo si blocca aprendo gli occhi?', o: ['delta', 'alfa', 'gamma'], g: 1, s: 'L\'alfa: è massimo a occhi chiusi e si riduce aprendo gli occhi o concentrandosi.' },
  { q: 'Perché si fa la media di molte prove per ottenere un ERP?', o: ['per amplificare il rumore', 'perché il rumore non agganciato allo stimolo si cancella', 'perché l\'ERP cresce con il tempo'], g: 1, s: 'Il rumore non è agganciato allo stimolo e si riduce come 1/√N; la risposta agganciata resta.' },
  { q: 'Quale misura distingue un\'emozione piacevole da una spiacevole?', o: ['la conduttanza cutanea', 'il riflesso di trasalimento', 'la frequenza delle risposte spontanee'], g: 1, s: 'Il trasalimento segue la valenza; la conduttanza segue l\'attivazione.' },
  { q: 'Dove nasce la ERN?', o: ['nel cingolo anteriore', 'nella corteccia visiva', 'nel cervelletto'], g: 0, s: 'La sorgente stimata è nel cingolo anteriore, che monitora errori e conflitti.' }
];
function quizHtml() {
  return QUIZ.map((x, i) => `<div class="sv-quiz" data-qi="${i}"><p><b>${i + 1}.</b> ${H(x.q)}</p><div class="sv-chips">${x.o.map((o, j) => `<button class="chip" type="button" data-q="${j}">${H(o)}</button>`).join('')}</div><p class="small" data-qs hidden>${H(x.s)}</p></div>`).join('');
}
const CARDS = [
  ['EEG: what generates the scalp signal and which bands are there?', 'Summed postsynaptic potentials of synchronously active cortical pyramidal neurons, paced largely by thalamocortical circuits. Delta 1-4 Hz (deep sleep), theta 4-8 Hz (drowsiness, hippocampal networks), alpha 8-13 Hz (relaxed wakefulness, eyes closed, blocked by eye opening), beta 13-30 Hz (active attention), gamma >30 Hz (perception, binding).'],
  ['Why are ERPs obtained by averaging, and how does noise change with the number of trials?', 'Background EEG and artifacts are not time-locked to the event, so they cancel out in the average while the time-locked response remains. Noise decreases with 1/√N (100 trials → one tenth).'],
  ['P300: paradigm, latency, topography and meaning', 'Oddball paradigm (rare target among frequent standards). Positive peak around 300 ms or later; P3b is parietal, P3a frontal (novelty). Larger for rare, relevant stimuli; latency grows with classification difficulty (Sutton 1965; Polich 2007).'],
  ['N400: what elicits it?', 'A negative wave around 400 ms after a word that is semantically unexpected in its context (Kutas & Hillyard 1980). Its amplitude tracks meaning processing; latency is remarkably constant.'],
  ['Error-related negativity (ERN)', 'Fronto-central negativity within about 100 ms after an error, response-locked; estimated generator in the anterior cingulate cortex (Falkenstein 1991; van Veen & Carter 2002). Followed by the error positivity (Pe).'],
  ['Readiness potential (Bereitschaftspotential)', 'Slow negative shift starting about a second or more before a voluntary movement, over the vertex (supplementary motor area and motor cortex); described by Kornhuber & Deecke (1965).'],
  ['Fear-potentiated startle: circuit and evidence', 'Basic reflex: cochlear nucleus → caudal pontine reticular nucleus → motor neurons (blink). The central amygdala enhances it during fear: central amygdala lesions abolish potentiation but not the reflex in rats (Hitchcock & Davis 1986). In humans startle is larger during unpleasant and smaller during pleasant pictures (Lang 1990).'],
  ['Skin conductance response: parameters and what it measures', 'Purely sympathetic (cholinergic sudomotor fibres). Latency 1-3 s, rise time 1-3 s, amplitude 0.1-1 µS, half recovery 2-10 s; tonic SCL vs phasic SCR. Indexes arousal, not valence.'],
  ['Respiratory sinus arrhythmia and HRV', 'Heart rate rises during inspiration (stretch receptors → NTS reduce vagal outflow) and falls during expiration; high-frequency HRV (about 0.15-0.4 Hz) mainly reflects the vagal brake. Higher resting HRV correlates with prefrontal and executive efficiency (Thayer 2009, correlational).']
];
function wire(el) {
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.eeg) { S.data.stato = b.dataset.eeg; S.save(); stopAnim(); el.querySelectorAll('[data-eeg]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('sgEegP').setAttribute('d', eegPath(b.dataset.eeg, 0)); $('sgStD').innerHTML = `<b>${H(STATI[b.dataset.eeg].t)}.</b> ${H(STATI[b.dataset.eeg].d)}`; $('sgBars').innerHTML = barre(b.dataset.eeg); $('sgPlay').textContent = '▶ Fai scorrere'; return; }
    if (b.id === 'sgPlay') {
      if (timer) { stopAnim(); b.textContent = '▶ Fai scorrere'; return; }
      let t = 0; b.textContent = '❚❚ Ferma';
      timer = setInterval(() => { const p = $('sgEegP'); if (!p || !document.body.contains(p)) { stopAnim(); return; } t += 0.08; p.setAttribute('d', eegPath(S.data.stato, t)); }, 80);
      return;
    }
    if (b.dataset.erp != null) {
      const n = +b.dataset.erp;
      if (!n) { ERPc.s = []; ERPc.r = []; ERPc.ns = ERPc.nr = 0; ERPc.last = null; rnd = rng(42); } else aggiungi(n);
      $('sgErp').innerHTML = erpSvg(); $('sgErpT').textContent = erpTesto(); return;
    }
    if (b.dataset.comp) { S.data.comp = b.dataset.comp; S.save(); el.querySelectorAll('[data-comp]').forEach(x => { const on = x === b; x.setAttribute('aria-selected', String(on)); x.setAttribute('aria-pressed', String(on)); }); $('sgComp').innerHTML = compSvg(b.dataset.comp); $('sgCompT').innerHTML = compTesto(b.dataset.comp, !!(window.ATLAS && window.ATLAS.PL && window.ATLAS.PL.some(p => p.id === 'p3'))); return; }
    if (b.dataset.tav) { if (L.openTav) L.openTav(b.dataset.tav); return; }
    if (b.dataset.atl) { const A = window.ATLAS; if (A && A.open) { A.open('p3', b.dataset.atl); L.go('atlante', () => A.open('p3', b.dataset.atl)); } return; }
    if (b.dataset.q != null) { const box = b.closest('[data-qi]'), x = QUIZ[+box.dataset.qi], j = +b.dataset.q; box.querySelectorAll('[data-q]').forEach(c => { c.classList.toggle('ok', +c.dataset.q === x.g); c.classList.toggle('no', c === b && j !== x.g); }); box.querySelector('[data-qs]').hidden = false; return; }
    if (b.id === 'sgFc') { const P = window.PIANO; if (!P || !P.addCard) return; for (const [q, a] of CARDS) P.addCard(q, a, 'psicofis', null); S.data.fc = true; S.save(); b.disabled = true; b.textContent = 'Flashcard create'; }
  };
}
window.addEventListener('hashchange', () => { if (location.hash !== '#segnali') stopAnim(); });
L.show_segnali = render;
L.SEGNALI = { STATI, COMP, CARDS, ERP: ERPc };
if (location.hash === '#segnali') render();
})();
