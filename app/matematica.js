/* Le formule nei testi (docs/STRUTTURA.md, «Le formule»). Non c'entra con le formule delle Tabelle, che sono calcoli (web/formule.js).
   Nel testo una formula sta fra $…$, oppure fra $$…$$ quando sta da sola. Si disegna con KaTeX (web/vendor/katex), caricato la prima volta che serve.
   Un posto solo: dovunque l'app mostri un testo, questo file trova le formule e le disegna; campi da scrivere e codice restano come sono.
   Un prezzo non è una formula: «costa $5 e $10» resta così. E i testi scritti prima della 1.0.15 non cambiano da soli: le formule
   che c'erano già stanno in st.formule.ferme finché non le confermi (Impostazioni › Studio) o non usi il pulsante Formula.
   KaTeX gira senza fiducia (trust: false) e con limiti: niente collegamenti, immagini, HTML o macro che si moltiplicano. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(null); else root.MATEMATICA = factory(root);
})(typeof self !== 'undefined' ? self : this, function (W) {
  const MAX = 2000;
  // dentro $…$ deve esserci qualcosa da formula: un segno, un comando, oppure una o due lettere da sole
  const daFormula = s => /[\\^_=<>+*/|{}≤≥≈≠∑∫√→±·×÷]/.test(s) || /^\p{L}['′]{0,2}$/u.test(s) || /^\d{0,4}\p{L}{1,2}$/u.test(s) || /^[-−]\s?(\d+([.,]\d+)?|\p{L})$/u.test(s) || /^\p{L}{1,2}\([^()]{1,20}\)$/u.test(s) || /^\p{L}\s?[-−]\s?[\p{L}\d]$/u.test(s);
  // «$5 al kg + $10»: una cifra e poi una parola è un prezzo, salvo che ci siano comandi
  const prezzo = s => /^\d[\d.,]*\s+\p{L}{2,}/u.test(s) && !/[\\^_{}]/.test(s);
  const codice = s => /^[A-Z_][A-Z0-9_]{2,}\b(?!\s*=)/.test(s) && !/\\/.test(s) || /^\{[\w.]+\}/.test(s) || /^\(.*\)$/.test(s) && !/[\\^_=+]/.test(s);   // $HOME, ${nome}, $(comando)
  /* divide un testo: [{ t }] testo, [{ f, blocco, da, a }] formula */
  function spezza(testo) {
    const s = String(testo == null ? '' : testo), o = []; let i = 0, da = 0;
    if (!s.includes('$')) return s ? [{ t: s }] : [];
    const metti = (f, blocco, a, z) => { if (a > da) o.push({ t: s.slice(da, a) }); o.push({ f, blocco, da: a, a: z }); da = i = z; };
    while ((i = s.indexOf('$', i)) >= 0) {
      if (s[i - 1] === '\\') { i++; continue; }
      if (s[i + 1] === '$') {
        let z = s.indexOf('$$', i + 2); while (z > 0 && s[z - 1] === '\\') z = s.indexOf('$$', z + 2);
        const f = z < 0 ? '' : s.slice(i + 2, z).trim();
        if (f && f.length <= MAX && !/\n\s*\n/.test(f) && !f.includes('$')) { metti(f, true, i, z + 2); continue; }
        i += 2; continue;
      }
      const c = s[i + 1]; if (!c || /\s/.test(c) || /[\p{L}\d]/u.test(s[i - 1] || '')) { i++; continue; }
      let z = i + 1; while (z < s.length && s[z] !== '$' && s[z] !== '\n') z += s[z] === '\\' ? 2 : 1;
      const f = s[z] === '$' ? s.slice(i + 1, z) : '';
      if (!f || f.length > MAX || /\s$/.test(f) || /[\p{L}\d]/u.test(s[z + 1] || '') || s[z + 1] === '$' || !daFormula(f) || prezzo(f) || codice(f)) { i++; continue; }
      metti(f, false, i, z + 1);
    }
    if (da < s.length) o.push({ t: s.slice(da) }); return o;
  }
  const ce = t => String(t || '').includes('$') && spezza(t).some(x => x.f), formule = t => spezza(t).filter(x => x.f).map(x => x.f);
  const OPZ = blocco => ({ displayMode: !!blocco, throwOnError: true, trust: false, strict: 'ignore', maxExpand: 300, maxSize: 20, output: 'htmlAndMathml', macros: {} });
  // comandi che non c'entrano con una formula: fuori anche se KaTeX li saprebbe leggere
  const FUORI = /\\(href|url|includegraphics|html[A-Za-z]*|def|gdef|edef|xdef|let|futurelet|newcommand|renewcommand|providecommand|global|long|csname|input|include|write|char|catcode|verb)(?![A-Za-z])/;
  /* { html } oppure { errore } in parole semplici */
  function disegna(f, blocco, K) {
    const s = String(f || '').trim(); K = K || (W && W.katex); if (!K) return { errore: 'attesa' };
    if (!s) return { errore: 'La formula è vuota.' }; if (s.length > MAX) return { errore: 'La formula è troppo lunga. Dividila in due.' };
    const no = FUORI.exec(s); if (no) return { errore: 'Questo comando qui non si usa:', che: '\\' + no[1] };
    try { return { html: K.renderToString(s, OPZ(blocco)) }; } catch (e) { return Object.assign({ errore: 'La formula non è completa.' }, spiega(String(e && e.message || ''), s)); }
  }
  // dagli errori di KaTeX a una frase che si capisce
  function spiega(m, s) {
    const u = /Undefined control sequence: (\\[A-Za-z]+|\\.)/.exec(m); if (u) return { errore: 'Non conosco questo comando:', che: u[1] };
    const conta = c => s.split(c).length - s.split('\\' + c).length;
    if (conta('{') > conta('}')) return { errore: 'Manca una parentesi graffa chiusa: }' }; if (conta('{') < conta('}')) return { errore: 'C\'è una parentesi graffa chiusa in più: }' };
    if (/\\left|\\right/.test(m)) return { errore: '\\left e \\right vanno in coppia.' };
    if (/Double (super|sub)script/.test(m)) return { errore: 'Due esponenti o due pedici di fila: mettili fra graffe.' };
    if (/Too many expansions|maximum/.test(m)) return { errore: 'La formula è troppo complicata.' };
    if (/\\begin|\\end|environment/.test(m)) return { errore: '\\begin e \\end vanno in coppia.' }; return {};
  }
  /* «2H2 + O2 -> 2H2O», «Ca2+», «SO4 2-», «SO4^2-»: pedici, cariche e frecce. Con un elemento solo il numero prima del segno è la carica
     (Fe3+), con più elementi è un pedice (NH4+). Quello che non è chimica resta com'è. */
  function chimica(t) {
    const s = String(t || '').trim(); if (!s) return '';
    const pezzo = p => {
      if (/^(<->|<=>|⇌)$/.test(p)) return '\\rightleftharpoons '; if (/^(->|→|=>)$/.test(p)) return '\\rightarrow '; if (/^(<-|←)$/.test(p)) return '\\leftarrow '; if (p === '+') return '+';
      let m = /^(\d+(?:[.,]\d+)?|\d+\/\d+)?((?:[A-Z][a-z]?\d*|[()\[\]]\d*|[·.]\d*)+)(?:\^?(\d*[+\-−]))?(\((?:s|l|g|aq)\))?$/.exec(p); if (!m) return p.replace(/[\\{}$^_%#&~]/g, '');
      let [, n = '', c, q = '', stato = ''] = m; if (/^[+\-−]$/.test(q) && !p.includes('^') && /^[A-Z][a-z]?\d$/.test(c)) { q = c.slice(-1) + q; c = c.slice(0, -1); }
      return n + c.replace(/([A-Za-z)\]])(\d+)/g, '$1_{$2}').replace(/[·.]/g, '\\cdot ') + (q ? `^{${q.replace('−', '-')}}` : '') + stato;
    };
    return `\\mathrm{${s.replace(/([A-Za-z\d)\]])\s+(\d*[+\-−])(?=\s|$)/g, (m, a, b) => (/^\d/.test(b) ? a + '^' + b : m)).replace(/(<->|<=>|->|=>|<-|→|←|⇌)/g, ' $1 ').split(/\s+/).filter(Boolean).map(pezzo).join(' ')}}`;
  }
  /* ---------- le formule scritte prima ---------- */
  const pulisci = x => { const o = x && typeof x === 'object' && !Array.isArray(x) ? x : null; return o ? { mod: +o.mod || 0, ferme: [...new Set((Array.isArray(o.ferme) ? o.ferme : []).filter(f => typeof f === 'string' && f.length <= MAX))].slice(0, 2000) } : null; };
  function inDati(x, o = new Set()) { if (typeof x === 'string') { if (x.includes('$')) for (const f of formule(x)) o.add(f); } else if (x && typeof x === 'object') for (const v of Object.values(x)) inDati(v, o); return o; }
  // la prima volta con questa versione: quello che c'è già resta testo
  function diPrima(st) { if (!st.formule) { const { formule: _, ...resto } = st; st.formule = { mod: 0, ferme: [...inDati(resto)].slice(0, 2000) }; } else st.formule = pulisci(st.formule); return st.formule; }
  const unisci = (a, b) => { a = pulisci(a) || { mod: 0, ferme: [] }; b = pulisci(b) || { mod: 0, ferme: [] }; if (a.mod !== b.mod) return a.mod > b.mod ? a : b; return { mod: a.mod, ferme: [...new Set(a.ferme.concat(b.ferme))].slice(0, 2000) }; };
  const P = { spezza, ce, formule, disegna, chimica, spiega, pulisci, inDati, diPrima, unisci, MAX, OPZ };
  if (!W) return P;

  const D = document, H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ferme = () => { const s = W.PIANO && W.PIANO.st; return s && s.formule ? s.formule.ferme : []; };
  let carico = null;
  function carica() {
    if (W.katex) return Promise.resolve(true);
    return carico || (carico = new Promise(ok => {
      const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/katex/katex.min.css'; D.head.appendChild(l);
      const s = D.createElement('script'); s.src = 'vendor/katex/katex.min.js'; s.onload = () => ok(!!W.katex); s.onerror = () => { carico = null; ok(false); }; D.head.appendChild(s);
    }));
  }
  // il testo con le formule disegnate, per chi costruisce una pagina a parte (stampe, file): prima si chiama carica()
  const html = t => spezza(t).map(x => { if (x.t != null) return H(x.t); const r = ferme().includes(x.f) ? {} : disegna(x.f, x.blocco); return r.html ? `<span class="fm${x.blocco ? ' fmb' : ''}" translate="no">${r.html}</span>` : H(x.blocco ? `$$${x.f}$$` : `$${x.f}$`); }).join('');
  /* ---------- nella pagina ---------- */
  const MAI = 'script,style,textarea,input,select,option,pre,code,kbd,title,svg,canvas,[contenteditable],.katex,.fm,.fmm,math,#vwBody,[data-nofm]';
  let miei = 0;
  function nodo(n) {
    const t = n.nodeValue; if (!t || t.indexOf('$') < 0 || t.indexOf('$', t.indexOf('$') + 1) < 0) return;
    const p = n.parentElement; if (!p || p.closest(MAI)) return; const L = spezza(t), F = ferme(); if (!L.some(x => x.f && !F.includes(x.f))) return;
    if (!W.katex) { carica().then(ok => { if (ok && n.isConnected) nodo(n); }); return; }
    const fr = D.createDocumentFragment();
    for (const x of L) {
      const grezzo = x.t != null ? x.t : t.slice(x.da, x.a), r = x.f && !F.includes(x.f) ? disegna(x.f, x.blocco) : null;
      if (!r || !r.html) { fr.appendChild(D.createTextNode(grezzo)); continue; }
      const s = D.createElement('span'); s.className = 'fm' + (x.blocco ? ' fmb' : ''); s.setAttribute('translate', 'no'); s.dataset.fm = grezzo; s.innerHTML = r.html; fr.appendChild(s);
    }
    if (fr.childNodes.length === 1 && fr.firstChild.nodeType === 3) return; miei++; p.replaceChild(fr, n);
  }
  function giro(r) {
    if (r.nodeType === 3) return nodo(r); if (r.nodeType !== 1 && r.nodeType !== 11 || r.nodeType === 1 && (r.closest(MAI) || !r.textContent.includes('$'))) return;
    const w = D.createTreeWalker(r, 4), L = []; while (w.nextNode()) if (w.currentNode.nodeValue.includes('$')) L.push(w.currentNode); L.forEach(nodo);
  }
  const oss = new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') nodo(m.target); else for (const n of m.addedNodes) if (n.isConnected) giro(n); } });
  function parti() { giro(D.body); oss.observe(D.body, { childList: true, subtree: true, characterData: true }); }
  // copiando si porta via il testo della formula, non i pezzi del disegno
  D.addEventListener('copy', e => { const s = W.getSelection(); if (!s || s.isCollapsed || !e.clipboardData) return; const f = s.getRangeAt(0).cloneContents(); if (!f.querySelector || !f.querySelector('.fm')) return; f.querySelectorAll('.fm').forEach(x => x.replaceWith(D.createTextNode(x.dataset.fm || ''))); const b = D.createElement('div'); b.appendChild(f); e.clipboardData.setData('text/plain', b.innerText || b.textContent); e.clipboardData.setData('text/html', b.innerHTML); e.preventDefault(); });
  // le formule di prima diventano formule: tutte, o solo quella appena scritta con il pulsante
  function conferma(f) { const S = W.PIANO.st, L = ferme(); if (f && !L.includes(f)) return; S.formule = { mod: f ? S.formule.mod : Date.now(), ferme: f ? L.filter(x => x !== f) : [] }; W.PIANO.save(); giro(D.body); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', parti); else parti();
  return Object.assign(P, { carica, html, giro, conferma, ferme, disegnate: () => miei });
});
