/* Pacchetto «Fisica» (prova): tavole-simulazione. Ogni figura ha cursori che cambiano i parametri,
   un grafico calcolato dalla legge fisica, parti cliccabili, racconto a passi e quiz.
   Il motore che le mostra è in web/tavole.js. */
window.MECT = (function () {
const NS = 'http://www.w3.org/2000/svg';
/* ---------- primitive (stesse classi delle tavole di neuroscienze) ---------- */
function L(k, ax, ay, lx, ly, txt, anc) {
  const a = anc || (lx < ax - 2 ? 'end' : lx > ax + 2 ? 'start' : 'middle');
  const tx = lx + (a === 'end' ? -4 : a === 'start' ? 4 : 0), lines = String(txt).split('\n'), ty = ly + 4 - (lines.length - 1) * 7;
  return `<g class="tl" data-p="${k}"><path d="M${ax} ${ay}L${lx} ${ly}"/><circle cx="${ax}" cy="${ay}" r="1.6"/><text x="${tx}" y="${ty}" text-anchor="${a}">${lines.map((t, i) => `<tspan x="${tx}" dy="${i ? 14 : 0}">${t}</tspan>`).join('')}</text></g>`;
}
function LT(k, x, y, txt, anc = 'middle') {
  return `<g class="tl nl" data-p="${k}"><text x="${x}" y="${y}" text-anchor="${anc}">${txt}</text></g>`;
}
const P = (k, inner) => `<g class="tp" data-p="${k}">${inner}</g>`;
const T = (x, y, t, a = 'middle', cls = 'tt') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const defs = `<defs><marker id="fxA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
const arr = (x1, y1, x2, y2, col, w = 2.2, id = '') => `<path${id ? ` id="${id}"` : ''} d="M${x1} ${y1}L${x2} ${y2}" stroke="${col}" stroke-width="${w}" fill="none" marker-end="url(#fxA)"/>`;
const slider = (lab, min, max, step, val, unit, aria) => `<label class="tavsl">${lab}<input type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${aria}"><span class="mut small" data-u>${unit}</span></label>`;
const fmt = (v, d = 2) => Number(v).toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: d });
/* riquadro di un grafico: assi, griglia leggera, etichette */
function axes(x, y, w, h, xl, yl, ticks = []) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#d9cdb8"/>`;
  for (let i = 1; i < 4; i++) s += `<path d="M${x} ${y + h * i / 4}H${x + w}" stroke="#efe7da"/>`;
  s += `<path d="M${x} ${y + h}H${x + w + 8}M${x} ${y + h}V${y - 8}" stroke="#4a3a2c" stroke-width="1.2" fill="none" marker-end="url(#fxA)"/>`;
  s += T(x + w / 2, y + h + 36, xl, 'middle', 'sm') + T(x - 6, y - 14, yl, 'start', 'sm');
  return s + ticks.map(([tx, t]) => T(tx, y + h + 16, t, 'middle', 'sm')).join('');
}
/* animazione che si ferma da sola quando la tavola viene chiusa */
function loop(svg, fn) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.requestAnimationFrame) { fn(0); return; }
  const t0 = performance.now();
  const tick = now => { if (!svg.isConnected) return; fn((now - t0) / 1000); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

const F = {};

/* =====================================================================
   1. PENDOLO E OSCILLATORE SMORZATO
   ===================================================================== */
const PD = { px: 220, py: 70, scale: 150, gx: 470, gy: 110, gw: 380, gh: 220, tmax: 12 };
const pendState = { L: 1, g: 0.1, th0: 25 };
function pendCurve(L, gam, th0) {
  const w = Math.sqrt(9.81 / L), A = th0;
  let d = '', up = '', lo = '';
  for (let i = 0; i <= 240; i++) {
    const t = PD.tmax * i / 240, x = PD.gx + PD.gw * i / 240;
    const e = A * Math.exp(-gam * t), th = e * Math.cos(w * t);
    const y = v => PD.gy + PD.gh / 2 - v / 45 * (PD.gh / 2);
    d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y(th).toFixed(1);
    up += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y(e).toFixed(1);
    lo += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y(-e).toFixed(1);
  }
  return { d, up, lo, T: 2 * Math.PI / w };
}
F.pendolo = {
  titolo: 'Il pendolo: oscillazioni e smorzamento',
  breve: 'Pendolo e oscillatore smorzato',
  gruppo: 'Meccanica', w: 900, h: 470, corso: '',
  didascalia: 'Una massa appesa a un filo oscilla attorno alla verticale. Per piccole ampiezze il periodo dipende solo dalla lunghezza del filo e da g: T = 2π√(L/g). L\'attrito fa calare l\'ampiezza in modo esponenziale (inviluppo tratteggiato).',
  svg() {
    const c = pendCurve(pendState.L, pendState.g, pendState.th0), Lp = pendState.L * PD.scale, th = pendState.th0 * Math.PI / 180;
    const bx = PD.px + Lp * Math.sin(th), by = PD.py + Lp * Math.cos(th);
    const tk = [0, 3, 6, 9, 12].map(t => [PD.gx + PD.gw * t / PD.tmax, t + ' s']);
    return defs +
      P('perno', `<rect x="${PD.px - 60}" y="${PD.py - 14}" width="120" height="14" fill="#a08e6c"/><path d="M${PD.px - 60} ${PD.py - 14}l10 -10M${PD.px - 40} ${PD.py - 14}l10 -10M${PD.px - 20} ${PD.py - 14}l10 -10M${PD.px} ${PD.py - 14}l10 -10M${PD.px + 20} ${PD.py - 14}l10 -10M${PD.px + 40} ${PD.py - 14}l10 -10" stroke="#6b5a48"/><circle cx="${PD.px}" cy="${PD.py}" r="5" fill="#4a3a2c"/>`) +
      `<path d="M${PD.px} ${PD.py}V${PD.py + 330}" stroke="#b9ad99" stroke-dasharray="5 5"/>` +
      P('ang', `<path id="pd-arc" d="M${PD.px} ${PD.py + 60}A60 60 0 0 0 ${PD.px + 60 * Math.sin(th)} ${PD.py + 60 * Math.cos(th)}" stroke="#d9480f" fill="none" stroke-width="1.6"/><text id="pd-tht" class="pot" x="${PD.px + 16}" y="${PD.py + 84}">θ</text>`) +
      `<g id="pd-sw" transform="rotate(${-pendState.th0} ${PD.px} ${PD.py})">` +
        P('filo', `<path id="pd-str" d="M${PD.px} ${PD.py}V${PD.py + Lp}" stroke="#4a3a2c" stroke-width="2"/>`) +
        P('tens', arr(PD.px, PD.py + Lp - 26, PD.px, PD.py + Lp - 86, '#1c7ed6', 2.6, 'pd-tv')) +
        P('massa', `<circle id="pd-bob" cx="${PD.px}" cy="${PD.py + Lp}" r="22" fill="#4dabf7" stroke="#1864ab" stroke-width="2"/>`) +
      `</g>` +
      P('peso', arr(bx, by + 24, bx, by + 96, '#c92a2a', 2.6, 'pd-wv')) +
      L('perno', PD.px - 60, PD.py - 7, PD.px - 120, PD.py + 10, 'Punto di\nsospensione') +
      L('filo', PD.px - 2, PD.py + 40, PD.px - 110, PD.py + 70, 'Filo (lunghezza L)') +
      L('ang', PD.px + 20, PD.py + 70, PD.px + 80, PD.py + 40, 'Angolo θ') +
      `<circle cx="60" cy="380" r="7" fill="#4dabf7" stroke="#1864ab"/>` + LT('massa', 74, 385, 'Massa m', 'start') +
      `<path d="M50 408H72" stroke="#1c7ed6" stroke-width="2.6" marker-end="url(#fxA)"/>` + LT('tens', 82, 413, 'Tensione del filo', 'start') +
      `<path d="M50 436H72" stroke="#c92a2a" stroke-width="2.6" marker-end="url(#fxA)"/>` + LT('peso', 82, 441, 'Peso mg', 'start') +
      axes(PD.gx, PD.gy, PD.gw, PD.gh, 'tempo', 'angolo θ (gradi)', tk) +
      `<path d="M${PD.gx} ${PD.gy + PD.gh / 2}H${PD.gx + PD.gw}" stroke="#b9ad99"/>` +
      P('inv', `<path id="pd-up" d="${c.up}" stroke="#868e96" stroke-dasharray="6 4" fill="none" stroke-width="1.4"/><path id="pd-lo" d="${c.lo}" stroke="#868e96" stroke-dasharray="6 4" fill="none" stroke-width="1.4"/>`) +
      P('curva', `<path id="pd-c" d="${c.d}" stroke="#1c7ed6" fill="none" stroke-width="2"/>`) +
      `<circle id="pd-dot" cx="${PD.gx}" cy="${PD.gy}" r="5" fill="#d9480f"/>` +
      L('curva', PD.gx + 66, PD.gy + 40, PD.gx + 170, PD.gy - 24, 'θ(t): l\'oscillazione') +
      L('inv', PD.gx + PD.gw - 40, PD.gy + 70, PD.gx + PD.gw - 40, PD.gy - 24, 'Inviluppo θ₀·e^(−γt)', 'middle') +
      P('per', `<rect x="${PD.gx}" y="${PD.gy + PD.gh + 50}" width="380" height="70" rx="10" fill="#f8f1e5" stroke="#e6dccb"/>`) +
      `<text id="pd-T" class="dn" x="${PD.gx + 16}" y="${PD.gy + PD.gh + 78}">Periodo T = ${fmt(c.T)} s</text>` +
      `<text id="pd-f" class="sm" x="${PD.gx + 16}" y="${PD.gy + PD.gh + 102}">T = 2π√(L/g), con g = 9,81 m/s²: non dipende dalla massa</text>` +
      L('per', PD.gx + 2, PD.gy + PD.gh + 84, PD.gx - 40, PD.gy + PD.gh + 84, 'Periodo', 'end');
  },
  parts: {
    perno: ['Punto di sospensione', 'Il punto fisso attorno a cui ruota il pendolo. Si assume senza attrito.'],
    filo: ['Filo (lunghezza L)', 'Inestensibile e di massa trascurabile. Più è lungo, più lento è il pendolo: T cresce come √L.'],
    ang: ['Angolo θ', 'Lo spostamento dalla verticale. Per angoli piccoli (sotto i 15° circa) sin θ ≈ θ e il moto è armonico.'],
    massa: ['Massa m', 'Il corpo che oscilla. La massa si semplifica nell\'equazione del moto: non cambia il periodo.'],
    tens: ['Tensione del filo', 'La forza del filo sulla massa, lungo il filo. Insieme alla componente del peso dà la forza centripeta.'],
    peso: ['Peso mg', 'Verso il basso. La sua componente lungo l\'arco, −mg sin θ, è la forza di richiamo che riporta la massa al centro.'],
    curva: ['θ(t)', 'L\'angolo nel tempo: una cosinusoide θ₀ e^(−γt) cos(ωt), con ω = √(g/L).'],
    inv: ['Inviluppo esponenziale', 'Con attrito (γ > 0) l\'ampiezza cala come e^(−γt): l\'energia viene dissipata in calore.'],
    per: ['Periodo', 'Il tempo di un\'oscillazione completa: T = 2π√(L/g). Nel pendolo smorzato debole è quasi uguale.']
  },
  controls(ctl, svg) {
    ctl.innerHTML = slider('Lunghezza L', 0.3, 2, 0.05, pendState.L, '1,00 m', 'Lunghezza del filo in metri') +
      slider('Smorzamento γ', 0, 0.5, 0.01, pendState.g, '0,10 s⁻¹', 'Coefficiente di smorzamento') +
      slider('Ampiezza θ₀', 5, 40, 1, pendState.th0, '25°', 'Ampiezza iniziale in gradi');
    const [iL, iG, iA] = ctl.querySelectorAll('input'), us = ctl.querySelectorAll('[data-u]');
    let s = Object.assign({}, pendState), c = pendCurve(s.L, s.g, s.th0), t0 = 0;
    const draw = () => {
      c = pendCurve(s.L, s.g, s.th0); t0 = performance.now() / 1000;
      us[0].textContent = fmt(s.L) + ' m'; us[1].textContent = fmt(s.g) + ' s⁻¹'; us[2].textContent = s.th0 + '°';
      const Lp = s.L * PD.scale;
      svg.querySelector('#pd-c').setAttribute('d', c.d); svg.querySelector('#pd-up').setAttribute('d', c.up); svg.querySelector('#pd-lo').setAttribute('d', c.lo);
      svg.querySelector('#pd-str').setAttribute('d', `M${PD.px} ${PD.py}V${PD.py + Lp}`);
      svg.querySelector('#pd-bob').setAttribute('cy', PD.py + Lp);
      svg.querySelector('#pd-tv').setAttribute('d', `M${PD.px} ${PD.py + Lp - 26}L${PD.px} ${PD.py + Lp - 86}`);
      svg.querySelector('#pd-T').textContent = `Periodo T = ${fmt(c.T)} s`;
    };
    const pose = th => {
      const Lp = s.L * PD.scale, r = th * Math.PI / 180, bx = PD.px + Lp * Math.sin(r), by = PD.py + Lp * Math.cos(r);
      svg.querySelector('#pd-sw').setAttribute('transform', `rotate(${(-th).toFixed(2)} ${PD.px} ${PD.py})`);
      svg.querySelector('#pd-wv').setAttribute('d', `M${bx.toFixed(1)} ${(by + 24).toFixed(1)}L${bx.toFixed(1)} ${(by + 96).toFixed(1)}`);
      const a = Math.abs(r) < 0.01 ? 0.01 * Math.sign(r || 1) : r;
      svg.querySelector('#pd-arc').setAttribute('d', `M${PD.px} ${PD.py + 60}A60 60 0 0 ${a > 0 ? 0 : 1} ${(PD.px + 60 * Math.sin(a)).toFixed(1)} ${(PD.py + 60 * Math.cos(a)).toFixed(1)}`);
    };
    const read = () => { s = { L: +iL.value, g: +iG.value, th0: +iA.value }; draw(); };
    [iL, iG, iA].forEach(i => { i.oninput = read; });
    loop(svg, () => {
      const t = (performance.now() / 1000 - t0) % PD.tmax, w = Math.sqrt(9.81 / s.L), th = s.th0 * Math.exp(-s.g * t) * Math.cos(w * t);
      pose(th);
      svg.querySelector('#pd-dot').setAttribute('cx', (PD.gx + PD.gw * t / PD.tmax).toFixed(1));
      svg.querySelector('#pd-dot').setAttribute('cy', (PD.gy + PD.gh / 2 - th / 45 * PD.gh / 2).toFixed(1));
    });
    return v => { const [a, b] = String(v).split(':').map(Number); iL.value = a; iG.value = b; read(); };
  },
  passi: [
    { testo: 'La massa, spostata di un angolo θ₀ e lasciata andare, oscilla attorno alla verticale.', parts: ['massa', 'ang'], val: '1:0' },
    { testo: 'Due forze: il peso verso il basso e la tensione lungo il filo. La componente del peso lungo l\'arco, −mg sin θ, la riporta sempre al centro.', parts: ['peso', 'tens'] },
    { testo: 'Per angoli piccoli il moto è armonico: θ(t) = θ₀ cos(ωt), con ω = √(g/L). Senza attrito l\'ampiezza resta costante.', parts: ['curva'], val: '1:0' },
    { testo: 'Allunga il filo a 2 m: il periodo cresce come √L (da 2,0 s a 2,8 s). La massa non conta.', parts: ['filo', 'per'], val: '2:0' },
    { testo: 'Con l\'attrito l\'ampiezza cala come e^(−γt): l\'energia meccanica diventa calore. È l\'oscillatore smorzato.', parts: ['inv', 'curva'], val: '1:0.3' }
  ]
};

/* =====================================================================
   2. CIRCUITO RC: CARICA DEL CONDENSATORE
   ===================================================================== */
const RC = { gx: 470, gy: 70, gw: 380, gh: 240, tmax: 2, V0: 9 };
const rcState = { R: 4.7, C: 47 };
function rcCurves(R, C) {
  const tau = R * 1e3 * C * 1e-6; let v = '', i = '';
  for (let k = 0; k <= 200; k++) {
    const t = RC.tmax * k / 200, x = RC.gx + RC.gw * k / 200, e = Math.exp(-t / tau);
    v += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (RC.gy + RC.gh - (1 - e) * RC.gh).toFixed(1);
    i += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (RC.gy + RC.gh - e * RC.gh).toFixed(1);
  }
  return { v, i, tau };
}
F.rc = {
  titolo: 'Il circuito RC: come si carica un condensatore',
  breve: 'Circuito RC (carica)',
  gruppo: 'Elettromagnetismo', w: 900, h: 450, corso: '',
  didascalia: 'Chiudendo l\'interruttore la batteria carica il condensatore attraverso la resistenza. La tensione sul condensatore sale come V₀(1 − e^(−t/τ)) e la corrente cala come e^(−t/τ), con la costante di tempo τ = RC.',
  svg() {
    const c = rcCurves(rcState.R, rcState.C), tx = RC.gx + RC.gw * Math.min(1, c.tau / RC.tmax);
    const tk = [0, 0.5, 1, 1.5, 2].map(t => [RC.gx + RC.gw * t / RC.tmax, fmt(t, 1) + ' s']);
    const zig = (() => { let d = 'M150 110'; for (let k = 0; k < 6; k++) d += `L${165 + k * 20} ${k % 2 ? 122 : 98}`; return d + 'L290 110'; })();
    return defs +
      `<path d="M70 110H150M290 110H370V180M370 240V330H70V250M70 210V110" stroke="#4a3a2c" stroke-width="2.4" fill="none"/>` +
      P('batt', `<path d="M40 210H100M55 222H85M40 234H100M55 246H85" stroke="#4a3a2c" stroke-width="3"/><text class="tt" x="108" y="216">+</text><text class="tt" x="108" y="252">−</text>`) +
      P('res', `<path d="${zig}" stroke="#d9480f" stroke-width="2.6" fill="none"/>`) +
      P('cond', `<path d="M335 180H405M335 240H405" stroke="#1864ab" stroke-width="5"/><g id="rc-q"><text class="pl" x="418" y="186">+q</text><text class="pl" x="418" y="246">−q</text></g>`) +
      P('sw', `<circle cx="70" cy="330" r="3.5" fill="#4a3a2c"/><path d="M70 330L110 312" stroke="#4a3a2c" stroke-width="2.4"/><circle cx="120" cy="330" r="3.5" fill="#4a3a2c"/>`) +
      `<path d="M120 330H370" stroke="#4a3a2c" stroke-width="2.4" fill="none"/>` +
      P('corr', `<path id="rc-ip" d="M90 110H140" stroke="#2f9e44" stroke-width="2.6" marker-end="url(#fxA)"/>`) +
      `<path id="rc-loop" d="M70 110H370V200M370 220V330H70V110" fill="none" stroke="none"/>` +
      L('batt', 100, 234, 170, 262, 'Batteria\nV₀ = 9 V', 'start') +
      L('res', 220, 98, 220, 70, 'Resistenza R', 'middle') +
      L('cond', 340, 240, 300, 196, 'Condensatore C', 'end') +
      L('sw', 95, 320, 160, 380, 'Interruttore', 'start') +
      L('corr', 110, 110, 100, 60, 'Corrente I', 'middle') +
      axes(RC.gx, RC.gy, RC.gw, RC.gh, 'tempo', 'frazione del valore massimo', tk) +
      P('vc', `<path id="rc-v" d="${c.v}" stroke="#1864ab" stroke-width="2.4" fill="none"/>`) +
      P('ic', `<path id="rc-i" d="${c.i}" stroke="#2f9e44" stroke-width="2.4" fill="none" stroke-dasharray="7 4"/>`) +
      P('tau', `<path id="rc-tl" d="M${tx} ${RC.gy}V${RC.gy + RC.gh}" stroke="#d9480f" stroke-dasharray="4 4"/><path d="M${RC.gx} ${RC.gy + RC.gh * 0.37}H${RC.gx + RC.gw}" stroke="#e8b7a0" stroke-dasharray="2 4"/>`) +
      `<text id="rc-tt" class="pot" x="${tx + 6}" y="${RC.gy + 16}">τ</text>` +
      L('vc', RC.gx + RC.gw - 40, RC.gy + 14, RC.gx + RC.gw - 30, RC.gy - 26, 'Tensione V_C(t)', 'middle') +
      L('ic', RC.gx + RC.gw - 60, RC.gy + RC.gh - 6, RC.gx + RC.gw - 60, RC.gy + RC.gh + 40, 'Corrente I(t)', 'middle') +
      L('tau', RC.gx + RC.gw, RC.gy + RC.gh * 0.37, RC.gx + RC.gw + 10, RC.gy + RC.gh * 0.37, '63%', 'start') +
      `<rect x="${RC.gx}" y="${RC.gy + RC.gh + 58}" width="380" height="62" rx="10" fill="#f8f1e5" stroke="#e6dccb"/>` +
      `<text id="rc-T" class="dn" x="${RC.gx + 16}" y="${RC.gy + RC.gh + 84}">τ = RC = ${fmt(c.tau * 1000, 0)} ms</text>` +
      `<text class="sm" x="${RC.gx + 16}" y="${RC.gy + RC.gh + 106}">Dopo τ il condensatore è al 63%, dopo 5τ è carico (99%).</text>`;
  },
  parts: {
    batt: ['Batteria', 'Mantiene una differenza di potenziale costante V₀ e spinge le cariche nel circuito.'],
    res: ['Resistenza R', 'Limita la corrente: I = (V₀ − V_C)/R. Più è grande, più lenta è la carica.'],
    cond: ['Condensatore C', 'Due armature isolate che accumulano cariche opposte, q = C·V_C. Più capacità vuol dire più carica da accumulare.'],
    sw: ['Interruttore', 'Alla chiusura (t = 0) il condensatore è scarico e tutta la tensione cade sulla resistenza.'],
    corr: ['Corrente I', 'Massima all\'inizio, V₀/R, poi cala man mano che il condensatore si carica e si oppone alla batteria.'],
    vc: ['Tensione sul condensatore', 'V_C(t) = V₀(1 − e^(−t/τ)): sale in fretta all\'inizio, poi si avvicina lentamente a V₀.'],
    ic: ['Corrente nel tempo', 'I(t) = (V₀/R)·e^(−t/τ): cala in modo esponenziale fino a zero, quando il condensatore è carico.'],
    tau: ['Costante di tempo τ', 'τ = RC. Al tempo τ la tensione è al 63% del massimo e la corrente al 37%.']
  },
  controls(ctl, svg) {
    ctl.innerHTML = slider('Resistenza R', 1, 10, 0.1, rcState.R, '4,7 kΩ', 'Resistenza in kiloohm') + slider('Capacità C', 10, 100, 1, rcState.C, '47 µF', 'Capacità in microfarad');
    const [iR, iC] = ctl.querySelectorAll('input'), us = ctl.querySelectorAll('[data-u]');
    let tau = 0;
    const read = () => {
      const R = +iR.value, C = +iC.value, c = rcCurves(R, C); tau = c.tau;
      us[0].textContent = fmt(R, 1) + ' kΩ'; us[1].textContent = C + ' µF';
      svg.querySelector('#rc-v').setAttribute('d', c.v); svg.querySelector('#rc-i').setAttribute('d', c.i);
      const tx = RC.gx + RC.gw * Math.min(1, c.tau / RC.tmax);
      svg.querySelector('#rc-tl').setAttribute('d', `M${tx} ${RC.gy}V${RC.gy + RC.gh}`); svg.querySelector('#rc-tt').setAttribute('x', tx + 6);
      svg.querySelector('#rc-T').textContent = `τ = RC = ${fmt(c.tau * 1000, 0)} ms`;
    };
    [iR, iC].forEach(i => { i.oninput = read; }); read();
    // la freccia della corrente gira nel circuito, più lenta quando la corrente cala
    const path = svg.querySelector('#rc-loop'), ip = svg.querySelector('#rc-ip'), len = path.getTotalLength ? path.getTotalLength() : 0;
    let pos = 0, last = 0;
    loop(svg, t => {
      if (!len) return;
      const tt = t % 4, I = Math.exp(-tt / Math.max(tau, 0.02)), dt = Math.min(0.05, t - last); last = t;
      pos = (pos + dt * 260 * I) % len;
      const a = path.getPointAtLength(pos), b = path.getPointAtLength(Math.min(len, pos + 30));
      ip.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      ip.style.opacity = (0.15 + 0.85 * I).toFixed(2);
      svg.querySelector('#rc-q').style.opacity = (1 - I).toFixed(2);
    });
    return v => { const [r, c] = String(v).split(':').map(Number); iR.value = r; iC.value = c; read(); };
  },
  passi: [
    { testo: 'Si chiude l\'interruttore: il condensatore è scarico, quindi tutta la tensione della batteria cade sulla resistenza e la corrente parte al massimo, V₀/R.', parts: ['sw', 'corr', 'batt'], val: '4.7:47' },
    { testo: 'Le cariche si accumulano sulle armature: q = C·V_C. Più il condensatore è carico, più si oppone alla batteria.', parts: ['cond'] },
    { testo: 'Per questo la corrente cala in modo esponenziale e la tensione V_C sale verso V₀.', parts: ['vc', 'ic'] },
    { testo: 'La costante di tempo τ = RC dice quanto è veloce: dopo τ si è al 63%, dopo 5τ la carica è completa.', parts: ['tau'] },
    { testo: 'Raddoppia R o C e τ raddoppia: la curva si allunga. Prova con R = 10 kΩ e C = 100 µF (τ = 1 s).', parts: ['res', 'cond', 'tau'], val: '10:100' }
  ]
};

/* =====================================================================
   3. INTERFERENZA DA DUE FENDITURE (YOUNG)
   ===================================================================== */
const YG = { sx: 60, bx: 260, scx: 640, cy: 235, D: 380, half: 190 };
const ygState = { lam: 550, d: 40 };
function wlColor(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  const h = v => Math.round(255 * Math.pow(v, 0.8)).toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}
function ygPattern(lam, d) {
  // y sullo schermo in px; scala: lo schermo è a D, frange ogni λD/d (in unità arbitrarie scelte perché si vedano)
  const k = 2.2 * lam / d, pts = [];
  for (let i = 0; i <= 190; i++) {
    const y = -YG.half + 2 * YG.half * i / 190, beta = Math.PI * y / k, env = (() => { const a = Math.PI * y / 260; return a ? Math.pow(Math.sin(a) / a, 2) : 1; })();
    pts.push([y, Math.pow(Math.cos(beta), 2) * env]);
  }
  return { pts, frangia: k };
}
F.interferenza = {
  titolo: 'Interferenza da due fenditure: l\'esperimento di Young',
  breve: 'Doppia fenditura (Young)',
  gruppo: 'Onde e ottica', w: 900, h: 470, corso: '',
  didascalia: 'Una luce monocromatica attraversa due fenditure vicine. Le due onde si sovrappongono: dove arrivano in fase si sommano (frange chiare), dove arrivano sfasate di mezza lunghezza d\'onda si annullano (frange scure). La distanza tra le frange è Δy = λD/d.',
  svg() {
    const col = wlColor(ygState.lam), p = ygPattern(ygState.lam, ygState.d), s1 = YG.cy - ygState.d / 2, s2 = YG.cy + ygState.d / 2;
    let rings = '';
    for (let r = 20; r < 380; r += 26) rings += `<path d="M${YG.bx} ${s1 - r}A${r} ${r} 0 0 1 ${YG.bx} ${s1 + r}" /><path d="M${YG.bx} ${s2 - r}A${r} ${r} 0 0 1 ${YG.bx} ${s2 + r}" />`;
    let plane = ''; for (let x = YG.sx + 40; x < YG.bx; x += 26) plane += `<path d="M${x} ${YG.cy - 150}V${YG.cy + 150}"/>`;
    const curve = p.pts.map(([y, I], i) => (i ? 'L' : 'M') + (YG.scx + 20 + I * 140).toFixed(1) + ' ' + (YG.cy + y).toFixed(1)).join('');
    const bands = p.pts.map(([y, I]) => `<rect x="${YG.scx - 14}" y="${(YG.cy + y).toFixed(1)}" width="14" height="2.2" fill="${col}" opacity="${I.toFixed(2)}"/>`).join('');
    return defs + `<rect x="0" y="0" width="900" height="470" fill="#fff"/>` +
      P('sorg', `<rect x="${YG.sx - 30}" y="${YG.cy - 28}" width="40" height="56" rx="8" fill="#343a40"/><circle cx="${YG.sx + 4}" cy="${YG.cy}" r="7" fill="${col}"/>`) +
      P('piane', `<g id="yg-pl" stroke="${col}" stroke-width="2" opacity=".8">${plane}</g>`) +
      P('bar', `<rect x="${YG.bx - 6}" y="${YG.cy - 200}" width="12" height="${200 - ygState.d / 2 - 4}" fill="#495057" id="yg-b1"/><rect x="${YG.bx - 6}" y="${s1 + 4}" width="12" height="${ygState.d - 8}" fill="#495057" id="yg-b2"/><rect x="${YG.bx - 6}" y="${s2 + 4}" width="12" height="${200 - ygState.d / 2 - 4}" fill="#495057" id="yg-b3"/>`) +
      `<clipPath id="yg-clip"><rect x="${YG.bx + 6}" y="${YG.cy - 200}" width="${YG.scx - YG.bx - 22}" height="400"/></clipPath>` + P('onde', `<g id="yg-r" clip-path="url(#yg-clip)" stroke="${col}" stroke-width="1.4" fill="none" opacity=".55">${rings}</g>`) +
      `<rect x="${YG.bx + 6}" y="0" width="0" height="0"/>` +
      P('schermo', `<rect x="${YG.scx - 16}" y="${YG.cy - YG.half}" width="18" height="${2 * YG.half}" fill="#111"/><g id="yg-bd">${bands}</g>`) +
      P('int', `<path d="M${YG.scx + 20} ${YG.cy - YG.half}V${YG.cy + YG.half}" stroke="#b9ad99"/><path id="yg-c" d="${curve}" stroke="#d9480f" stroke-width="2" fill="none"/>`) +
      P('dd', `<path id="yg-dd" d="M${YG.bx - 26} ${s1}V${s2}" stroke="#4a3a2c" stroke-width="1.4" marker-start="url(#fxA)" marker-end="url(#fxA)"/>`) +
      `<path d="M${YG.bx} ${YG.cy + 215}H${YG.scx - 8}" stroke="#4a3a2c" stroke-width="1.2" marker-start="url(#fxA)" marker-end="url(#fxA)"/>` + T((YG.bx + YG.scx) / 2, YG.cy + 210, 'D', 'middle', 'pot') +
      L('sorg', YG.sx - 10, YG.cy + 28, YG.sx - 10, YG.cy + 80, 'Sorgente\nmonocromatica', 'middle') +
      L('piane', YG.sx + 92, YG.cy - 150, YG.sx + 92, YG.cy - 185, 'Onda piana', 'middle') +
      L('bar', YG.bx, YG.cy - 160, YG.bx + 40, YG.cy - 205, 'Doppia fenditura', 'start') +
      L('dd', YG.bx - 26, YG.cy, YG.bx - 60, YG.cy + 110, 'Distanza d', 'end') +
      L('onde', YG.bx + 120, YG.cy - 150, YG.bx + 150, YG.cy - 205, 'Onde circolari\nche si sovrappongono', 'start') +
      L('schermo', YG.scx - 8, YG.cy + YG.half - 10, YG.scx + 40, YG.cy + YG.half + 28, 'Schermo: frange', 'start') +
      L('int', YG.scx + 100, YG.cy - 40, YG.scx + 180, YG.cy - 150, 'Intensità I(y)', 'start') +
      `<text id="yg-t" class="dn" x="20" y="${YG.cy + 200}">Δy = λD/d = ${fmt(ygState.lam / ygState.d, 1)} mm</text>` + T(20, YG.cy + 220, 'con lo schermo a D = 1 m', 'start', 'sm');
  },
  parts: {
    sorg: ['Sorgente monocromatica', 'Luce di una sola lunghezza d\'onda λ, coerente: le onde partono con una fase ben definita.'],
    piane: ['Onda piana', 'Lontano dalla sorgente i fronti d\'onda sono piani paralleli, distanti λ l\'uno dall\'altro.'],
    bar: ['Doppia fenditura', 'Due aperture strette e vicine: per il principio di Huygens ognuna diventa una nuova sorgente.'],
    onde: ['Onde circolari', 'Dalle due fenditure partono onde che si sovrappongono: dove una cresta incontra una cresta l\'onda si rinforza.'],
    dd: ['Distanza d tra le fenditure', 'Più le fenditure sono vicine, più le frange sullo schermo si allargano: Δy = λD/d.'],
    schermo: ['Frange sullo schermo', 'Bande chiare dove la differenza di cammino è un multiplo di λ, scure dove è un multiplo dispari di λ/2.'],
    int: ['Intensità I(y)', 'I ∝ cos²(π d y / λD), modulata dalla diffrazione di ogni singola fenditura (l\'inviluppo che cala ai lati).']
  },
  controls(ctl, svg) {
    ctl.innerHTML = slider('Lunghezza d\'onda λ', 400, 700, 5, ygState.lam, '550 nm', 'Lunghezza d\'onda in nanometri') + slider('Distanza d', 20, 80, 1, ygState.d, '40', 'Distanza tra le fenditure');
    const [iL, iD] = ctl.querySelectorAll('input'), us = ctl.querySelectorAll('[data-u]');
    let lam = ygState.lam, d = ygState.d;
    const read = () => {
      lam = +iL.value; d = +iD.value; const col = wlColor(lam), p = ygPattern(lam, d), s1 = YG.cy - d / 2, s2 = YG.cy + d / 2;
      us[0].textContent = lam + ' nm'; us[1].textContent = d + ' µm';
      svg.querySelector('#yg-pl').setAttribute('stroke', col); svg.querySelector('#yg-r').setAttribute('stroke', col);
      svg.querySelector('#yg-c').setAttribute('d', p.pts.map(([y, I], i) => (i ? 'L' : 'M') + (YG.scx + 20 + I * 140).toFixed(1) + ' ' + (YG.cy + y).toFixed(1)).join(''));
      svg.querySelector('#yg-bd').innerHTML = p.pts.map(([y, I]) => `<rect x="${YG.scx - 14}" y="${(YG.cy + y).toFixed(1)}" width="14" height="2.2" fill="${col}" opacity="${I.toFixed(2)}"/>`).join('');
      const b1 = svg.querySelector('#yg-b1'), b2 = svg.querySelector('#yg-b2'), b3 = svg.querySelector('#yg-b3');
      b1.setAttribute('height', 200 - d / 2 - 4); b2.setAttribute('y', s1 + 4); b2.setAttribute('height', Math.max(1, d - 8)); b3.setAttribute('y', s2 + 4); b3.setAttribute('height', 200 - d / 2 - 4);
      svg.querySelector('#yg-dd').setAttribute('d', `M${YG.bx - 26} ${s1}V${s2}`);
      svg.querySelector('#yg-t').textContent = `Δy = λD/d = ${fmt(lam / d, 1)} mm`;
    };
    [iL, iD].forEach(i => { i.oninput = read; }); read();
    loop(svg, t => {
      const ph = (t * 30) % 26, s1 = YG.cy - d / 2, s2 = YG.cy + d / 2;
      let rings = '';
      for (let r = 20 + ph; r < 380; r += 26) rings += `<path d="M${YG.bx} ${(s1 - r).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${YG.bx} ${(s1 + r).toFixed(1)}"/><path d="M${YG.bx} ${(s2 - r).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${YG.bx} ${(s2 + r).toFixed(1)}"/>`;
      svg.querySelector('#yg-r').innerHTML = rings;
      let plane = ''; for (let x = YG.sx + 40 + ph; x < YG.bx; x += 26) plane += `<path d="M${x.toFixed(1)} ${YG.cy - 150}V${YG.cy + 150}"/>`;
      svg.querySelector('#yg-pl').innerHTML = plane;
    });
    return v => { const [a, b] = String(v).split(':').map(Number); iL.value = a; iD.value = b; read(); };
  },
  passi: [
    { testo: 'Una sorgente di luce di un solo colore manda un\'onda piana verso una barriera con due fenditure.', parts: ['sorg', 'piane'], val: '550:40' },
    { testo: 'Ogni fenditura diventa una nuova sorgente di onde circolari (principio di Huygens). Le due onde sono in fase.', parts: ['bar', 'onde'] },
    { testo: 'Sullo schermo le onde arrivano con cammini diversi. Se la differenza è un multiplo di λ si sommano: frangia chiara. Se è mezzo λ in più si annullano: frangia scura.', parts: ['schermo', 'int'] },
    { testo: 'Con la luce rossa (λ più lunga) le frange si allargano: Δy = λD/d.', parts: ['schermo', 'int'], val: '680:40' },
    { testo: 'Avvicinando le fenditure (d più piccola) le frange si allargano ancora. Questo esperimento del 1801 mostrò che la luce è un\'onda.', parts: ['dd', 'schermo'], val: '680:22' }
  ]
};

/* =====================================================================
   4. EFFETTO FOTOELETTRICO
   ===================================================================== */
const FE = { gx: 520, gy: 80, gw: 330, gh: 230, fmin: 4, fmax: 12, h: 4.136 /* eV·10^-15 s */ };
const METALLI = { sodio: ['Sodio', 2.28], zinco: ['Zinco', 4.3], rame: ['Rame', 4.7] };
const feState = { f: 8, n: 6, m: 'sodio' };
const feK = (f, W) => FE.h * f / 10 - W; // f in 10^14 Hz → E = h f in eV
F.fotoelettrico = {
  titolo: 'L\'effetto fotoelettrico: la luce fatta di fotoni',
  breve: 'Effetto fotoelettrico',
  gruppo: 'Fisica moderna', w: 900, h: 450, corso: '',
  didascalia: 'La luce colpisce un metallo ed estrae elettroni, ma solo se la sua frequenza supera una soglia. L\'energia di ogni fotone è E = hf: se supera il lavoro di estrazione W, l\'elettrone esce con energia cinetica K = hf − W. L\'intensità cambia quanti elettroni escono, non quanto sono veloci.',
  svg() {
    const W = METALLI[feState.m][1], f0 = W / FE.h * 10;
    const X = f => FE.gx + FE.gw * (f - FE.fmin) / (FE.fmax - FE.fmin), Y = k => FE.gy + FE.gh - k / 3 * FE.gh;
    const line = `M${X(Math.max(FE.fmin, f0))} ${Y(0)}L${X(FE.fmax)} ${Y(Math.max(0, feK(FE.fmax, W)))}`;
    const tk = [4, 6, 8, 10, 12].map(f => [X(f), f + '']);
    return defs +
      P('lamp', `<path d="M60 40L150 70L130 110L40 80z" fill="#343a40"/><circle cx="140" cy="88" r="10" fill="#ffd43b" id="fe-bulb"/>`) +
      P('fot', `<g id="fe-ph"></g>`) +
      P('met', `<rect x="140" y="290" width="260" height="40" fill="#adb5bd" stroke="#495057"/><path d="M140 300H400M140 310H400M140 320H400" stroke="#ced4da"/>`) +
      P('ele', `<g id="fe-el"></g>`) +
      L('lamp', 60, 50, 40, 26, 'Sorgente di luce', 'start') +
      L('fot', 172, 140, 250, 120, 'Fotoni E = hf', 'start') +
      L('met', 150, 330, 150, 370, 'Metallo (lavoro di estrazione W)', 'start') +
      L('ele', 330, 250, 420, 210, 'Elettroni emessi', 'start') +
      `<text id="fe-msg" class="dn" x="150" y="410">…</text>` +
      axes(FE.gx, FE.gy, FE.gw, FE.gh, 'frequenza f (10¹⁴ Hz)', 'energia cinetica massima K (eV)', tk) +
      P('soglia', `<path id="fe-f0" d="M${X(f0)} ${FE.gy}V${FE.gy + FE.gh}" stroke="#868e96" stroke-dasharray="5 4"/>`) +
      P('retta', `<path id="fe-l" d="${line}" stroke="#1864ab" stroke-width="2.4" fill="none"/>`) +
      `<circle id="fe-pt" cx="${X(feState.f)}" cy="${Y(Math.max(0, feK(feState.f, W)))}" r="6" fill="#d9480f"/>` +
      L('soglia', X(f0), FE.gy + 24, X(f0) + 24, FE.gy + 24, 'Soglia f₀ = W/h', 'start') +
      L('retta', FE.gx + FE.gw - 30, FE.gy + 60, FE.gx + FE.gw - 20, FE.gy + FE.gh + 64, 'K = hf − W: pendenza h', 'end');
  },
  parts: {
    lamp: ['Sorgente di luce', 'Ne scegli il colore (la frequenza) e l\'intensità, cioè quanti fotoni arrivano al secondo.'],
    fot: ['Fotoni', 'Pacchetti di energia E = hf (Einstein, 1905). Un fotone cede tutta la sua energia a un solo elettrone.'],
    met: ['Metallo', 'Gli elettroni sono legati: per uscire serve almeno il lavoro di estrazione W (sodio 2,28 eV, zinco 4,3 eV, rame 4,7 eV).'],
    ele: ['Elettroni emessi', 'Escono solo se hf > W. Più fotoni (più intensità) = più elettroni, ma ognuno ha al massimo K = hf − W.'],
    soglia: ['Frequenza di soglia', 'f₀ = W/h. Sotto questa frequenza nessun elettrone esce, per quanto intensa sia la luce.'],
    retta: ['Retta di Einstein', 'K_max cresce in modo lineare con f. La pendenza è la costante di Planck h, uguale per tutti i metalli.']
  },
  controls(ctl, svg) {
    ctl.innerHTML = slider('Frequenza f', 4, 12, 0.1, feState.f, '8,0 · 10¹⁴ Hz', 'Frequenza della luce in 10^14 hertz') +
      slider('Intensità', 1, 12, 1, feState.n, '6', 'Intensità della luce') +
      `<label class="tavsl">Metallo <select aria-label="Metallo">${Object.entries(METALLI).map(([k, [n, w]]) => `<option value="${k}">${n} (W = ${fmt(w)} eV)</option>`).join('')}</select></label>`;
    const [iF, iN] = ctl.querySelectorAll('input'), iM = ctl.querySelector('select'), us = ctl.querySelectorAll('[data-u]');
    const X = f => FE.gx + FE.gw * (f - FE.fmin) / (FE.fmax - FE.fmin), Y = k => FE.gy + FE.gh - k / 3 * FE.gh;
    let f = feState.f, n = feState.n, W = METALLI[feState.m][1];
    const read = () => {
      f = +iF.value; n = +iN.value; W = METALLI[iM.value][1];
      const f0 = W / FE.h * 10, K = feK(f, W), nm = 3000 / f;
      us[0].textContent = fmt(f, 1) + ' · 10¹⁴ Hz (' + Math.round(nm) + ' nm)'; us[1].textContent = n;
      svg.querySelector('#fe-bulb').setAttribute('fill', nm >= 380 && nm <= 750 ? wlColor(nm) : '#be4bdb');
      svg.querySelector('#fe-f0').setAttribute('d', `M${X(f0)} ${FE.gy}V${FE.gy + FE.gh}`);
      svg.querySelector('#fe-l').setAttribute('d', f0 >= FE.fmax ? '' : `M${X(Math.max(FE.fmin, f0))} ${Y(0)}L${X(FE.fmax)} ${Y(Math.min(3, Math.max(0, feK(FE.fmax, W))))}`);
      svg.querySelector('#fe-pt').setAttribute('cx', X(f)); svg.querySelector('#fe-pt').setAttribute('cy', Y(Math.min(3, Math.max(0, K))));
      svg.querySelector('#fe-msg').textContent = K > 0 ? `hf = ${fmt(FE.h * f / 10)} eV > W: escono elettroni con K fino a ${fmt(K)} eV` : `hf = ${fmt(FE.h * f / 10)} eV < W = ${fmt(W)} eV: nessun elettrone esce`;
    };
    [iF, iN].forEach(i => { i.oninput = read; }); iM.onchange = read; read();
    loop(svg, t => {
      const nm = 3000 / f, col = nm >= 380 && nm <= 750 ? wlColor(nm) : '#be4bdb', K = feK(f, W);
      let ph = '', el = '';
      for (let i = 0; i < n; i++) {
        const k = ((t * 0.9 + i / n) % 1), x0 = 150 + i * 12, y0 = 100, x1 = 170 + i * 18, y1 = 288;
        const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, wv = Array.from({ length: 6 }, (_, j) => `${j ? 'L' : 'M'}${(x - 10 + j * 4).toFixed(1)} ${(y - 6 + Math.sin(j * 1.6 + t * 10) * 4 - j * 1.5).toFixed(1)}`).join('');
        ph += `<path d="${wv}" stroke="${col}" stroke-width="2.2" fill="none"/>`;
        if (K > 0) {
          const e = ((t * (0.4 + K / 3) + i / n) % 1), ex = 180 + i * 18 + e * (60 + K * 40), ey = 286 - e * (140 + K * 30);
          el += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="5" fill="#1c7ed6"/><text class="ion" x="${ex.toFixed(1)}" y="${(ey + 3).toFixed(1)}" text-anchor="middle" fill="#fff">−</text>`;
        }
      }
      svg.querySelector('#fe-ph').innerHTML = ph; svg.querySelector('#fe-el').innerHTML = el;
    });
    return v => { const [a, b] = String(v).split(':'); iF.value = a; iN.value = b || iN.value; read(); };
  },
  passi: [
    { testo: 'Una luce colpisce il metallo. Per la fisica classica, una luce più intensa dovrebbe sempre riuscire a strappare elettroni.', parts: ['lamp', 'met'], val: '8:6' },
    { testo: 'Ma con luce rossa (f bassa) non esce nulla, anche aumentando l\'intensità. Prova: sotto la soglia nessun elettrone.', parts: ['soglia', 'lamp'], val: '4.5:12' },
    { testo: 'Einstein (1905): la luce è fatta di fotoni di energia E = hf. Un fotone dà tutta la sua energia a un elettrone.', parts: ['fot'], val: '8:6' },
    { testo: 'Se hf supera il lavoro di estrazione W l\'elettrone esce con energia cinetica K = hf − W: la retta ha pendenza h.', parts: ['ele', 'retta'], val: '10:6' },
    { testo: 'L\'intensità cambia solo quanti elettroni escono, non la loro energia. Per questa spiegazione Einstein ebbe il Nobel nel 1921.', parts: ['ele', 'lamp'], val: '10:12' }
  ]
};

const LIST = ['pendolo', 'rc', 'interferenza', 'fotoelettrico'];
return window.TAVOLE.crea(F, LIST);
})();
