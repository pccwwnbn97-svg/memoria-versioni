/* Motore delle tavole illustrate, comune a tutte le discipline.
   Un pacchetto disegna le sue figure (svg, parti, controlli, racconto a passi) e le passa a TAVOLE.crea:
   qui ci sono racconto, quiz «trova la struttura», schede delle parti e animazioni lungo i percorsi.
   Figura: { titolo, gruppo, w, h, corso, didascalia, svg(), parts: {chiave: [nome, testo]},
             controls(ctl, svg) → setter facoltativo, passi: [{ testo, parts, pulse, val, cls }] } */
window.TAVOLE = (function () {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function crea(F, LIST) {
  const GROUPS = [...new Set(LIST.map(id => F[id].gruppo))].map(g => [g, LIST.filter(id => F[id].gruppo === g)]);

  /* =====================================================================
     INTERFACCIA
     ===================================================================== */
  function render(el, id, opt = {}) {
    const f = F[id]; if (!f) return;
    const n = LIST.indexOf(id) + 1;
    el.innerHTML = `<div class="tav" data-zroot="1">
      <div class="tavbar"><button class="btn sm pri" type="button" data-a="story">▶ Racconto</button><button class="btn sm" type="button" data-a="quiz">? Mettiti alla prova</button><button class="btn sm" type="button" data-a="lab" aria-pressed="false">Nascondi nomi</button>${(f.toggles || []).map(([c, t]) => `<button class="btn sm" type="button" data-tg="${c}" aria-pressed="false">${t}</button>`).join('')}${window.ZOOM ? window.ZOOM.barra() : ''}</div>
      <div class="tavctl"${f.controls ? '' : ' hidden'}></div>
      <div class="tavwrap"><svg class="tavsvg" viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${H(f.titolo)}">${f.svg()}<g class="pulses"></g></svg></div>
      <p class="tavcap"><b class="fn">FIGURA ${n}</b> <b>${H(f.titolo)}.</b> ${H(f.didascalia)}</p>
      <div class="tavstep" hidden><div class="row"><button class="btn sm" type="button" data-a="prev" aria-label="Passo precedente">‹</button><span class="k"></span><button class="btn sm pri" type="button" data-a="next">Avanti ›</button><button class="btn sm" type="button" data-a="stop">Chiudi</button></div><p class="t" aria-live="polite"></p></div>
      <div class="tavinfo" aria-live="polite"><p class="mut small">Tocca una parte della figura o un nome per leggere cosa fa.</p></div>
    </div>`;
    const root = el.querySelector('.tav'), svg = root.querySelector('svg'), info = root.querySelector('.tavinfo'), stepBox = root.querySelector('.tavstep');
    const parts = f.parts || {};
    if (window.ZOOM) { const q = svg.parentElement; let L0 = 0; window.ZOOM.immagine(q, svg, { base: 'ferma', nat: () => { L0 = L0 || Math.max(640, q.clientWidth); return [L0, L0 * f.h / f.w]; } }); }
    let story = -1, quiz = null, pulseTok = 0, stepCls = [];
    const setter = f.controls ? f.controls(root.querySelector('.tavctl'), svg) : null;
    if (f.state) f.state(svg, 'rest');
    const keyOf = t => { const e = t.closest('[data-p]'); return e && parts[e.dataset.p] ? e.dataset.p : null; };
    const mark = (ks, dim) => {
      svg.querySelectorAll('[data-p].on').forEach(e => e.classList.remove('on'));
      (ks || []).forEach(k => svg.querySelectorAll(`[data-p="${k}"]`).forEach(e => e.classList.add('on')));
      svg.classList.toggle('dim', !!dim && !!(ks && ks.length));
    };
    const showInfo = k => {
      const [nm, tx] = parts[k];
      info.innerHTML = `<h3>${H(nm)}</h3><p>${H(tx)}</p><div class="row"><button class="btn sm" type="button" data-a="corso">Dove ne parla il corso</button>${opt.onMol ? '<button class="btn sm" type="button" data-a="mol">Molecole e farmaci</button>' : ''}</div>`;
      info.querySelector('[data-a="corso"]').onclick = () => opt.onCorso && opt.onCorso(nm.replace(/\(.*?\)|·.*$/g, '').trim(), f.corso);
      const m = info.querySelector('[data-a="mol"]'); if (m) m.onclick = () => opt.onMol(nm.replace(/\(.*?\)|·.*$/g, '').trim());
    };
    const stopPulse = () => { pulseTok++; svg.querySelector('.pulses').innerHTML = ''; };
    const pulse = ids => {
      stopPulse(); const tok = pulseTok, g = svg.querySelector('.pulses');
      const ps = ids.map(i => svg.querySelector('#' + i)).filter(Boolean); if (!ps.length) return;
      const dots = ps.map(() => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', '6'); c.setAttribute('class', 'pdot'); g.append(c); return c; });
      const lens = ps.map(p => p.getTotalLength()), dur = Math.max(900, Math.max(...lens) / 0.28);
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const t0 = performance.now();
      const tick = now => {
        if (tok !== pulseTok) return;
        const k = reduce ? 1 : ((now - t0) % (dur + 500)) / dur;
        ps.forEach((p, i) => { const q = p.getPointAtLength(Math.min(1, k) * lens[i]); dots[i].setAttribute('cx', q.x); dots[i].setAttribute('cy', q.y); dots[i].style.opacity = k > 1 ? 0 : 1; });
        if (!reduce) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const setToggle = (c, on) => { svg.classList.toggle(c, on); const b = root.querySelector(`[data-tg="${c}"]`); if (b) b.setAttribute('aria-pressed', String(on)); };
    const showStep = i => {
      const ps = f.passi || []; story = Math.max(0, Math.min(ps.length - 1, i)); const p = ps[story];
      stepBox.hidden = false; stepBox.querySelector('.k').textContent = `Passo ${story + 1} di ${ps.length}`;
      stepBox.querySelector('.t').textContent = p.testo;
      stepBox.querySelector('[data-a="next"]').textContent = story === ps.length - 1 ? 'Fine' : 'Avanti ›';
      stepBox.querySelector('[data-a="prev"]').disabled = story === 0;
      stepCls.forEach(c => setToggle(c, false)); stepCls = p.cls ? [p.cls] : []; stepCls.forEach(c => setToggle(c, true));
      if (f.state) f.state(svg, p.st || 'rest');
      if (setter && p.val != null) setter(p.val);
      mark(p.parts, true);
      if (p.pulse) pulse(p.pulse); else stopPulse();
    };
    const endStory = () => { story = -1; stepBox.hidden = true; stepCls.forEach(c => setToggle(c, false)); stepCls = []; mark([], false); stopPulse(); if (f.state) f.state(svg, 'rest'); };
    const shown = e => e.getClientRects().length > 0;
    const labelKeys = () => [...new Set([...svg.querySelectorAll('.tl[data-p]')].filter(e => !e.closest('[style*="display: none"]')).map(e => e.dataset.p).filter(k => parts[k] && [...svg.querySelectorAll(`.tp[data-p="${k}"]`)].some(shown)))];
    const nextQ = () => {
      const left = labelKeys().filter(k => !quiz.done.includes(k));
      if (!left.length) { info.innerHTML = `<h3>Quiz finito</h3><p>${quiz.ok} trovate al primo colpo su ${quiz.done.length}.</p>`; endQuiz(); return; }
      quiz.t = left[Math.floor(Math.random() * left.length)]; quiz.first = true; quiz.done.push(quiz.t);
      info.innerHTML = `<p class="qz">Trova: <b>${H(parts[quiz.t][0])}</b></p><p class="small mut">${quiz.done.length} di ${labelKeys().length} · ${quiz.ok} al primo colpo</p>`;
    };
    const endQuiz = () => { quiz = null; svg.classList.remove('quiz'); root.querySelector('[data-a="quiz"]').textContent = '? Mettiti alla prova'; };
    root.querySelector('.tavbar').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tg) { setToggle(b.dataset.tg, !svg.classList.contains(b.dataset.tg)); return; }
      if (b.dataset.a === 'story') { if (quiz) endQuiz(); showStep(0); stepBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      if (b.dataset.a === 'lab') { const off = !svg.classList.contains('nolab'); svg.classList.toggle('nolab', off); b.setAttribute('aria-pressed', String(off)); b.textContent = off ? 'Mostra nomi' : 'Nascondi nomi'; }
      if (b.dataset.a === 'quiz') {
        if (quiz) { info.innerHTML = `<p>Quiz interrotto: ${quiz.ok} trovate al primo colpo.</p>`; endQuiz(); return; }
        endStory(); quiz = { ok: 0, done: [] }; svg.classList.add('quiz'); mark([], false); b.textContent = 'Ferma il quiz'; nextQ();
      }
    };
    stepBox.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'prev') showStep(story - 1);
      if (b.dataset.a === 'next') { if (story >= f.passi.length - 1) endStory(); else showStep(story + 1); }
      if (b.dataset.a === 'stop') endStory();
    };
    svg.addEventListener('click', e => {
      const k = keyOf(e.target); if (!k) return;
      if (quiz) {
        if (e.target.closest('.tl')) return;
        if (k === quiz.t) { if (quiz.first) quiz.ok++; mark([k], false); setTimeout(() => { if (quiz) { mark([], false); nextQ(); } }, 650); }
        else { quiz.first = false; const p = info.querySelector('.small'); if (p) p.textContent = `No, quella è: ${parts[k][0]}. Riprova.`; }
        return;
      }
      if (story >= 0) endStory();
      mark([k], false); showInfo(k);
    });
    svg.addEventListener('mouseover', e => { if (quiz) return; const k = keyOf(e.target); svg.querySelectorAll('.hov').forEach(x => x.classList.remove('hov')); if (k) svg.querySelectorAll(`.tl[data-p="${k}"]`).forEach(x => x.classList.add('hov')); });
    svg.addEventListener('mouseleave', () => svg.querySelectorAll('.hov').forEach(x => x.classList.remove('hov')));
    return { destroy: () => { stopPulse(); } };
  }

  return { F, LIST, GROUPS, render, titolo: id => F[id] && F[id].titolo };
}
return { crea, H };
})();
