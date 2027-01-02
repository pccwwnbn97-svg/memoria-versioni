/* I video della Guida: il motore (docs/STRUTTURA.md, «I video della Guida»). Un video è un dato (web/guida-video/video.js): scene con
   una durata, una riga di testo, i pezzi da mostrare (web/guida-video/pezzi.js) e le mosse. Qui c'è l'unico componente che lo legge.
   Tutto si disegna in un riquadro isolato, un iframe senza codice: stessi stili e stesso tema dell'app, ma i suoi pulsanti non
   sono quelli veri, non si cliccano e non arrivano allo screen reader, che ha «Leggi i passaggi».
   - prepara(v, t): pura. Scene con le mosse in ordine di tempo. «scrivi» diventa tante mosse piccole. La scena dura quanto serve per leggerla.
   - crea(posto, video, o): il riquadro. Ogni scena si può ricostruire da sola: si va avanti, indietro e si riapre senza conti a parte.
   Le mosse: [ms, 'va'|'clic', nome] puntatore · 'mostra'|'togli' · 'scrivi'|'testo' · 'classe'|'noclasse' · 'stile' [proprietà, valore] · 'tema' (dark/light) · 'premi' [no] · 'spunta' [no] · 'apri'. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GUIDAMOTORE = f(root); })(typeof self !== 'undefined' ? self : this, function (W) {
  const LETTURA = 62, RITMO = 1.35, MINIMO = 15500, LARGO = { pc: [760, 350], tel: [360, 430] };   // ms per carattere; misure del riquadro
  function prepara(v, t) {
    const T = t || (x => x), R = v.inizio ? 1.05 : RITMO; let base = null, prima = [];
    const S = v.scene.map(s => {
      if (s.q) { base = s.q; prima = []; }
      const testo = T(s.t), M = [];
      for (const [ms0, op, chi, arg] of s.m || []) {
        const ms = Math.round(ms0 * R);
        if (op !== 'scrivi') { M.push({ ms, op, chi, arg: op === 'testo' ? T(arg) : arg }); continue; }
        const x = T(arg), L = [...x], passo = Math.max(1, Math.ceil(L.length / 28)), n = Math.ceil(L.length / passo);
        for (let i = 1; i <= n; i++) M.push({ ms: ms + Math.round(i * Math.min(60, 1500 / n)), op: 'testo', chi, arg: L.slice(0, i * passo).join('') });
      }
      M.sort((a, b) => a.ms - b.ms);
      const ult = M.length ? M[M.length - 1].ms + 1700 : 0, r = { t: testo, l: s.l ? T(s.l) : testo, q: base, prima: prima.slice(), m: M, d: Math.max(Math.round((s.d || 3000) * R), ult, 1300 + [...testo].length * LETTURA) };
      prima = prima.concat(M); return r;
    });
    const manca = MINIMO - durata(S); if (manca > 0) for (const s of S) s.d += Math.ceil(manca / S.length);   // i più corti: tempo in più per guardare
    return S;
  }
  const durata = S => S.reduce((a, s) => a + s.d, 0);

  function crea(posto, video, o) {
    const D = W.document, PZ = W.GUIDAPEZZI, T = o.t, forma = o.forma === 'tel' ? 'tel' : 'pc', [LW, LH] = o.misura || LARGO[forma], S = prepara(video, T);
    const fermo = !!o.fermo; let i = 0, da = 0, parti = 0, vivo = false, vel = 1, timer = null, k = 0, finito = false, fr, doc, corpo, punta, scena = 0, scala = 1, chiuso = false;
    posto.innerHTML = `<div class="gv-q" aria-hidden="true" inert><iframe tabindex="-1" sandbox="allow-same-origin" title=""></iframe></div>`;
    const q = posto.firstChild; fr = q.firstChild;
    const misura = () => { const w = q.clientWidth || LW; scala = w / LW; fr.style.transform = `scale(${scala})`; q.style.height = Math.round(LH * scala) + 'px'; };
    fr.style.cssText = `border:0;display:block;transform-origin:0 0;width:${LW}px;height:${LH}px`;
    // gli stili dell'app, copiati dalla pagina: il riquadro non scarica niente di nuovo
    const stili = [...D.querySelectorAll('link[rel="stylesheet"],style')].map(x => x.tagName === 'LINK' ? `<link rel="stylesheet" href="${x.href.replace(/"/g, '&quot;')}">` : `<style>${x.textContent}</style>`).join('');
    doc = fr.contentDocument; doc.open(); doc.write(`<!doctype html><html><head><base href="${D.baseURI.split('#')[0].replace(/"/g, '&quot;')}">${stili}<style>${CSS}</style></head><body class="gvb gvb-${forma}"><div id="gvc"></div><div id="gvp"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2 L4 19 L8.5 15 L11.5 21.5 L14.5 20 L11.6 13.8 L18 13.5 Z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg></div></body></html>`); doc.close();
    corpo = doc.getElementById('gvc'); punta = doc.getElementById('gvp');
    let tema = '';   // un video può mostrare l'altro tema, solo dentro al riquadro
    const veste = () => { const a = D.documentElement, b = doc.documentElement; for (const n of ['class', 'style', 'lang', 'data-theme']) { const v = a.getAttribute(n); if (v == null) b.removeAttribute(n); else b.setAttribute(n, v); } b.classList.remove('rail-open', 'chat-open', 'fg-on'); b.classList.add('gv-h'); if (tema) b.dataset.theme = tema; };
    veste(); const oss = W.MutationObserver ? new W.MutationObserver(veste) : null; if (oss) oss.observe(D.documentElement, { attributes: true });
    const el = n => corpo.querySelector(`[data-g="${n}"]`);
    function guarda(e, subito) {   // porta il pezzo dentro al riquadro e dice dov'è
      const r = e.getBoundingClientRect(), su = doc.scrollingElement || doc.documentElement; let dy = 0;
      if (r.bottom > LH - 24) dy = Math.min(r.bottom - LH + 60, r.top - 20); else if (r.top < 8) dy = r.top - 60;
      dy = Math.max(-su.scrollTop, Math.min(dy, su.scrollHeight - LH - su.scrollTop)); if (Math.abs(dy) > 2 && su.scrollTo) su.scrollTo({ top: su.scrollTop + dy, behavior: subito || fermo ? 'instant' : 'smooth' }); else dy = 0;
      return [/^(TEXTAREA|INPUT)$/.test(e.tagName) && r.width > 120 ? r.right - 50 : r.left + Math.min(r.width / 2, 60), r.top - dy + Math.min(r.height / 2, 24)];
    }
    function mossa(m, subito) {
      if (m.op === 'tema') { tema = m.arg || m.chi; veste(); return; }
      const e = el(m.chi); if (!e) { if (W.console) W.console.warn('Guida: manca', m.chi, 'in', video.id); return; }
      if (m.op === 'va' || m.op === 'clic') { const [x, y] = guarda(e, subito); punta.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; punta.classList.add('c'); if (m.op === 'clic' && !subito) { punta.classList.remove('p'); void punta.offsetWidth; punta.classList.add('p'); } }
      else if (m.op === 'mostra') { e.classList.remove('g-no'); if (!subito) { e.classList.add('g-in'); guarda(e, subito); } else if (fermo) guarda(e, true); }
      else if (m.op === 'togli') e.classList.add('g-no');
      else if (m.op === 'testo') { if ('value' in e && e.tagName !== 'BUTTON') e.value = m.arg; else e.textContent = m.arg; }
      else if (m.op === 'classe') e.classList.add(...m.arg.split(' ')); else if (m.op === 'noclasse') e.classList.remove(...m.arg.split(' '));
      else if (m.op === 'apri') e.open = true; else if (m.op === 'spunta') e.checked = m.arg !== false;
      else if (m.op === 'premi') e.setAttribute('aria-pressed', m.arg === false ? 'false' : 'true');
      else if (m.op === 'stile') e.style.setProperty(m.arg[0], m.arg[1]);
    }
    function monta(n) {
      i = n; k = 0; da = 0; finito = false; const s = S[i]; tema = ''; veste();
      doc.documentElement.classList.add('gv-sub'); corpo.innerHTML = PZ.disegna(s.q, { t: T, tel: forma === 'tel', W }); if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0; punta.classList.remove('c', 'p');
      for (const m of s.prima) mossa(m, true); if (fermo) { for (const m of s.m) mossa(m, true); punta.classList.remove('c'); k = s.m.length; const u = s.m.filter(m => m.op === 'clic').pop(), e = u && el(u.chi); if (e) e.classList.add('g-premuto'); }
      void corpo.offsetWidth; doc.documentElement.classList.remove('gv-sub');
      if (o.scena) o.scena(i, s);
    }
    const adesso = () => (vivo ? da + (Date.now() - parti) * vel : da);
    function ferma() { if (vivo) { da = adesso(); vivo = false; } clearTimeout(timer); timer = null; doc.documentElement.classList.add('gv-fermo'); dice(); }
    const dice = () => o.stato && o.stato({ vivo, i, n: S.length, d: S[i].d, da, vel, finito });
    function prossima() {   // un solo orologio: si sveglia alla prossima mossa, non a ogni fotogramma
      clearTimeout(timer); if (!vivo || chiuso) return; const s = S[i], x = adesso();
      while (k < s.m.length && s.m[k].ms <= x) mossa(s.m[k++]);
      if (x >= s.d - 1) { if (i < S.length - 1) { monta(i + 1); parti = Date.now(); dice(); return prossima(); } da = s.d; vivo = false; finito = true; dice(); if (o.fine) o.fine(); return; }
      timer = setTimeout(prossima, Math.max(8, ((k < s.m.length ? Math.min(s.m[k].ms, s.d) : s.d) - x) / vel));
    }
    function vai() { if (chiuso) return; if (finito) { monta(0); } parti = Date.now(); vivo = true; doc.documentElement.classList.remove('gv-fermo'); dice(); prossima(); }
    function scenaN(n) { const era = vivo; n = Math.max(0, Math.min(S.length - 1, n)); clearTimeout(timer); vivo = false; monta(n); if (era) vai(); else dice(); }
    function lento(si) { da = adesso(); parti = Date.now(); vel = si ? 0.5 : 1; doc.documentElement.style.setProperty('--gv', String(1 / vel)); dice(); prossima(); }
    const ro = W.ResizeObserver ? new W.ResizeObserver(misura) : null; if (ro) ro.observe(q); misura(); monta(0); doc.documentElement.classList.add('gv-fermo'); dice();
    // gli stili arrivano un attimo dopo: le posizioni si prendono da lì in poi
    const pronto = new Promise(ok => { let fatto = false; const via = () => { if (!fatto) { fatto = true; misura(); ok(); } }; fr.addEventListener('load', via); if (doc.readyState === 'complete') setTimeout(via, 0); setTimeout(via, 1500); });
    return { vai, ferma, scena: scenaN, lento, pronto, scene: S, stato: () => ({ vivo, i, vel, finito, t: adesso() }), doc: () => doc,
      chiudi() { chiuso = true; vivo = false; clearTimeout(timer); if (oss) oss.disconnect(); if (ro) ro.disconnect(); posto.innerHTML = ''; } };
  }
  // solo per il riquadro: le classi gv-/g- non esistono nell'app
  const CSS = `html.gv-h,html.gv-h body{margin:0!important;padding:0!important;overflow:hidden!important;height:auto;min-height:0}body.gvb{pointer-events:none;user-select:none}
#gvc{padding-bottom:26px;min-height:100vh;box-sizing:border-box}#gvp{position:fixed;left:0;top:0;z-index:999;opacity:0;transition:transform calc(650ms*var(--gv,1)) cubic-bezier(.4,0,.2,1),opacity .2s;transform:translate(380px,420px);filter:drop-shadow(0 2px 3px rgb(0 0 0/.35))}#gvp.c{opacity:1}
#gvp::after{content:"";position:absolute;left:-14px;top:-14px;width:36px;height:36px;border-radius:50%;border:3px solid var(--eo,#d6336c);opacity:0}#gvp.p::after{animation:gvp calc(.5s*var(--gv,1)) ease-out}@keyframes gvp{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.3);opacity:0}}
.gvb-tel #gvp svg{display:none}.gvb-tel #gvp::before{content:"";position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;background:rgb(40 40 60/.35);border:2px solid #fff;box-shadow:0 1px 5px rgb(0 0 0/.4)}
.g-no{display:none!important}.g-in{animation:gvin calc(.45s*var(--gv,1)) ease-out}@keyframes gvin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#gvc *{transition:background-color calc(.3s*var(--gv,1)),color .3s,width calc(.7s*var(--gv,1)),transform calc(.6s*var(--gv,1)),opacity calc(.4s*var(--gv,1)),stroke-dashoffset calc(1.1s*var(--gv,1)) linear}
html.gv-sub *,html.gv-sub *::after{transition:none!important;animation:none!important}html.gv-fermo *{animation-play-state:paused!important}
.gvb header.band.top{padding:14px 0!important}.gvb header.band.top h1{font-size:26px;margin:0}.gvb .band{padding:16px 0;scroll-margin:0}.gvb .wrap>h2{margin:0 0 12px}.gvb .wrap>*+*{margin-top:12px}.gvb .wrap{padding:0 20px;width:auto;max-width:none}.gvb-tel .wrap{padding:0 14px}.gvb .two{align-items:start}
.gvb .g-premuto,.gvb .g-luce{outline:3px solid var(--eo);outline-offset:2px}.g-doc{background:#fff;color:#1b1b28;border:1px solid var(--line);border-radius:6px;padding:16px 20px;line-height:1.75;font-size:15px}.g-doc h4{margin:0 0 6px;font-size:17px;color:#1b1b28}.g-doc p{margin:0}
.g-doc .g-sel{background:#b9d3ff!important}.g-doc mark.hl{background:var(--hc)!important}.g-doc{font-weight:400}.g-tr{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1}.g-tr.g-su{stroke-dashoffset:0}.g-gira{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}.g-gira>*{flex:1 1 220px;min-width:0}
.gvb #rail,.gvb #chatPanel,.gvb #foglio,.gvb #lnBar,.gvb .chd{position:static;inset:auto;width:auto;height:auto;max-height:none;transform:none;display:flex;box-shadow:none}.gvb .chd{background:none;padding:0;display:block}.gvb .chd-c{width:auto;max-width:520px;min-width:min(420px,100%);margin:0 auto;max-height:none;border:1px solid var(--line);box-shadow:0 6px 20px rgb(0 0 0/.12)}
.gvb #rail{flex-direction:column;width:220px;border:1px solid var(--line);border-radius:12px;padding:8px}.gvb #rail .rv{display:flex;width:auto}.gvb #rail .rt{position:static!important;width:auto!important;height:auto!important;clip:auto!important;display:inline}.gvb .cell .lab{font-size:10.5px;letter-spacing:-.01em}.gvb #albero{display:block!important}.gvb #rail .ar{flex-direction:row!important;justify-content:flex-start!important;text-align:left;width:auto;height:auto;gap:10px}.gvb .chip::before{display:none}.gvb .pfr{padding:7px 0}.gvb-tel .pfr{gap:4px;padding:5px 0}.gvb-tel .exnum{display:flex;flex-direction:row!important;gap:8px;align-items:baseline}.gvb #rail .af{display:none}.gvb textarea{resize:none;min-height:0}.gvb .g-premuto{border-radius:8px}
.gvb-tel .g-gira>*{flex-basis:100%}`;
  return { prepara, durata, crea, LARGO };
});
