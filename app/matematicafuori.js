/* Le formule dei testi quando escono dalla pagina (docs/STRUTTURA.md, «Le formule nei testi»). Modulo puro, accanto a web/matematica.js.
   - lineare(f) e inRiga(testo): la formula su una riga, con i segni Unicode («∫₀¹ x² dx»). Serve a schemi, notifiche e ricerca: non ha bisogno di KaTeX.
   - voce(f, lingua) e daLeggere(testo, lingua): la formula in parole, nella lingua in cui si legge.
   - mathml(f): per stampe, PDF e chat: la disegna il browser, senza caratteri da allegare.
   - omml(f): per Word, una formula vera che si può cambiare. Se un pezzo non si sa tradurre torna '' e in Word va il testo LaTeX.
   - versoAnki, daAnki: \(…\) e \[…\], il formato delle formule di Anki, nei due versi. proteggi, rimetti: le formule non passano da Markdown. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./matematica'), null); else root.MATEFUORI = f(root.MATEMATICA, root); })(typeof self !== 'undefined' ? self : this, function (MA, W) {
  const SEGNI = Object.fromEntries('alpha α beta β gamma γ delta δ epsilon ε varepsilon ε zeta ζ eta η theta θ vartheta θ iota ι kappa κ lambda λ mu μ nu ν xi ξ pi π rho ρ sigma σ tau τ upsilon υ phi φ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Phi Φ Psi Ψ Omega Ω le ≤ leq ≤ ge ≥ geq ≥ ne ≠ neq ≠ approx ≈ sim ∼ simeq ≃ equiv ≡ propto ∝ pm ± mp ∓ cdot · times × div ÷ ast ∗ infty ∞ partial ∂ nabla ∇ in ∈ notin ∉ cup ∪ cap ∩ subset ⊂ subseteq ⊆ supset ⊃ emptyset ∅ forall ∀ exists ∃ neg ¬ land ∧ wedge ∧ lor ∨ vee ∨ to → rightarrow → longrightarrow → leftarrow ← Rightarrow ⇒ implies ⇒ Leftarrow ⇐ Leftrightarrow ⇔ iff ⇔ leftrightarrow ↔ rightleftharpoons ⇌ uparrow ↑ downarrow ↓ mapsto ↦ sum ∑ prod ∏ int ∫ oint ∮ iint ∬ sqrt √ hbar ℏ ell ℓ Re ℜ Im ℑ angle ∠ perp ⊥ parallel ∥ circ ° degree ° ldots … dots … cdots ⋯ vdots ⋮ ddots ⋱ prime ′ langle ⟨ rangle ⟩ mid | vert | Vert ‖ lbrace { rbrace } lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ therefore ∴ dagger † bullet • star ⋆ oplus ⊕ otimes ⊗ aleph ℵ quad   qquad  '.split(' ').reduce((o, x, i, a) => (i % 2 ? o : o.concat([[x, a[i + 1] || ' ']])), []));
  const FUNZ = new Set('sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp lim limsup liminf max min sup inf det dim ker arg gcd deg Pr'.split(' ')), COPRE = { vec: '⃗', hat: '̂', bar: '̄', overline: '̄', tilde: '̃', dot: '̇', ddot: '̈', widehat: '̂', widetilde: '̃' };
  const SU = Object.fromEntries([...'0123456789+-=()niabcdefghjklmoprstuvwxyzTV'].map((c, i) => [c, [...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻᵀⱽ'][i]])), GIU = Object.fromEntries([...'0123456789+-=()aehijklmnoprstuvx'].map((c, i) => [c, [...'₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ'][i]]));
  SU['−'] = '⁻'; SU['°'] = '°'; SU['′'] = '′'; GIU['−'] = '₋';
  /* ---------- un lettore piccolo di LaTeX: nodi { k, … } ---------- */
  function leggi(src) {
    const s = String(src || ''); let i = 0, giri = 0;
    const salta = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    const nome = () => { const m = /^\\([A-Za-z]+|[\s\S])/.exec(s.slice(i, i + 40)); if (!m) return ''; i += m[0].length; return m[1]; };
    const grezzo = () => { salta(); if (s[i] !== '{') return s[i++] || ''; let n = 0, a = i + 1; for (; i < s.length; i++) { if (s[i] === '\\') { i++; continue; } if (s[i] === '{') n++; else if (s[i] === '}' && !--n) { i++; return s.slice(a, i - 1); } } return s.slice(a); };
    const arg = () => { salta(); if (s[i] === '{') { i++; const L = lista('}'); return { k: 'g', L }; } return uno() || { k: 'g', L: [] }; };
    function uno() {
      const c = s[i]; if (c == null) return null;
      if (c === '{') { i++; return { k: 'g', L: lista('}') }; }
      if (c !== '\\') { i++; if (c === '~') return { k: 't', v: ' ' }; if (c === "'") return { k: 't', v: '′' }; if (/\d/.test(c)) { const m = /^\d*(?:(?:\{,\}|[.,])\d+)*/.exec(s.slice(i)); i += m[0].length; return { k: 't', v: c + m[0].replace('{,}', ','), n: 1 }; } return { k: 't', v: c === '-' ? '−' : c, o: /[=+\-<>]/.test(c) ? 1 : 0 }; }
      const n = nome();
      if (/^[dt]?frac$|^cfrac$/.test(n)) { const a = arg(), b = arg(); return { k: 'fr', a, b }; } if (/^[dt]?binom$/.test(n)) { const a = arg(), b = arg(); return { k: 'mat', R: [[a], [b]] }; }
      if (n === 'sqrt') { salta(); let q = null; if (s[i] === '[') { i++; q = { k: 'g', L: lista(']') }; } return { k: 'rad', a: arg(), n: q }; }
      if (/^(text|textrm|textbf|textit|mbox|operatorname)$/.test(n)) return { k: 't', v: grezzo().replace(/\\([%&#_$])/g, '$1') };
      if (/^(mathrm|mathbf|mathit|mathsf|mathbb|mathcal|mathfrak|boldsymbol|bm|mathop|overbrace|underbrace|underline|boxed|phantom)$/.test(n)) return arg();
      if (COPRE[n]) return { k: 'cop', a: arg(), c: COPRE[n], n }; if (/^(displaystyle|textstyle|scriptstyle|limits|nolimits|big|Big|bigg|Bigg|bigl|bigr|Bigl|Bigr|nonumber|rm|bf|it)$/.test(n)) { return { k: 'g', L: [] }; }
      if (n === 'left' || n === 'right') { salta(); if (s[i] === '.') { i++; return { k: 'g', L: [] }; } return uno(); }
      if (n === 'begin') { const e = grezzo(); if (/^array/.test(e)) grezzo(); const R = [[]]; let c2 = []; const fine = () => { R[R.length - 1].push({ k: 'g', L: c2 }); c2 = []; };
        while (i < s.length && giri++ < 4000) { salta(); if (s.startsWith('\\end', i)) { nome(); grezzo(); break; } if (s[i] === '&') { i++; fine(); continue; } if (s.startsWith('\\\\', i)) { i += 2; fine(); R.push([]); continue; } const x = pezzo(); if (!x) break; c2.push(x); } fine(); const z = R.filter(r => r.some(x => x.L.length)); return { k: 'mat', R: z, casi: /cases/.test(e), nudo: /align|split|gather/.test(e), d: /^[vV]/.test(e) ? '|' : /^B/.test(e) ? '{' : /^p/.test(e) ? '(' : '[' }; }
      if (FUNZ.has(n)) return { k: 't', v: n, f: 1 }; if (/^[,;:!\s]$/.test(n)) return { k: 't', v: n === '!' ? '' : ' ' }; if (SEGNI[n] != null) return { k: 't', v: SEGNI[n], o: /[≤≥≠≈∼≡∝±∓·×÷∈→←⇒⇔↔⇌∪∩⊂⊆]/.test(SEGNI[n]) ? 1 : 0 };
      return { k: 't', v: n.length === 1 ? n : n };
    }
    function pezzo() { let b = uno(); if (!b) return null; let su = null, gi = null; for (;;) { salta(); if (s[i] === '^' && !su) { i++; su = arg(); } else if (s[i] === '_' && !gi) { i++; gi = arg(); } else if (s[i] === "'" && !su) { let n = ''; while (s[i] === "'") { n += '′'; i++; } su = { k: 't', v: n }; } else break; } return su || gi ? { k: 'sc', b, su, gi } : b; }
    function lista(fine) { const L = []; while (i < s.length && giri++ < 4000) { salta(); if (fine && s[i] === fine) { i++; return L; } if (i >= s.length) break; if (s[i] === '}') { i++; continue; } if (/[\^_]/.test(s[i])) { const c = s[i++], a = arg(); L.push({ k: 'sc', b: { k: 'g', L: [] }, su: c === '^' ? a : null, gi: c === '_' ? a : null }); continue; } const x = pezzo(); if (!x) break; L.push(x); } return L; }
    return { k: 'g', L: lista('') };
  }
  const tutti = (t, M) => t && [...t].every(c => M[c]) ? [...t].map(c => M[c]).join('') : '';
  function riga(n) {
    if (!n) return ''; const par = t => (/^[\p{L}\d.,∞°′]+$/u.test(t) || /^\(.*\)$/.test(t) && !/\).*\(/.test(t) ? t : '(' + t + ')');
    if (n.k === 't') return n.v; if (n.k === 'g') return n.L.map((x, i) => { const t = riga(x), pr = n.L[i - 1]; if (x.o && i && !(pr && pr.o)) return ' ' + t + ' '; if (x.f) return (i && !(pr && pr.o) ? ' ' : '') + t + (n.L[i + 1] && !(n.L[i + 1].k === 't' && /^[([]/.test(n.L[i + 1].v)) ? ' ' : ''); if (x.k === 'sc' && (x.b.f || /[∑∫∏∮]/.test(x.b.v || ''))) return t + ' '; return t; }).join('').replace(/ {2,}/g, ' ').replace(/^ | $/g, '');
    if (n.k === 'fr') return par(riga(n.a)) + '/' + par(riga(n.b)); if (n.k === 'rad') { const q = n.n ? riga(n.n) : ''; return (q && q !== '2' ? tutti(q, SU) || q : '') + '√' + par(riga(n.a)); }
    if (n.k === 'cop') { const t = riga(n.a); return t.length === 1 ? t + n.c : t; } if (n.k === 'mat') { const t = n.R.map(r => r.map(riga).join(n.casi ? ', ' : ' ')).join('; '); return n.nudo ? t : n.casi ? '{ ' + t : n.d === '(' ? `(${t})` : n.d === '|' ? `|${t}|` : `[${t}]`; }
    if (n.k === 'sc') { const g = n.gi && riga(n.gi), s = n.su && riga(n.su); return riga(n.b) + (g ? tutti(g.replace(/ /g, ''), GIU) || '_' + par(g) : '') + (s ? tutti(s.replace(/ /g, ''), SU) || '^' + par(s) : ''); } return '';
  }
  const lineare = f => riga(leggi(f)).normalize('NFC');
  const ferme = () => (MA.ferme ? MA.ferme() : []), pezzi = t => MA.spezza(t).map(x => (x.f && ferme().includes(x.f) ? { t: String(t).slice(x.da, x.a) } : x));
  const inRiga = t => (String(t || '').includes('$') ? pezzi(t).map(x => (x.t != null ? x.t : lineare(x.f))).join('') : String(t == null ? '' : t));
  /* ---------- in parole ---------- */
  const PAROLE = { '=': 'uguale', '+': 'più', '−': 'meno', '·': 'per', '×': 'per', '÷': 'diviso', '/': 'fratto', '<': 'minore di', '>': 'maggiore di', '≤': 'minore o uguale a', '≥': 'maggiore o uguale a', '≠': 'diverso da', '≈': 'circa uguale a', '±': 'più o meno', '∞': 'infinito', '→': 'freccia', '⇒': 'implica', '⇔': 'se e solo se', '⇌': 'in equilibrio con', '∈': 'appartiene a', '∪': 'unione', '∩': 'intersezione', '∀': 'per ogni', '∃': 'esiste', '∂': 'derivata parziale', '∇': 'nabla', '∑': 'somma', '∏': 'prodotto', '∫': 'integrale', '∮': 'integrale chiuso', '′': 'primo', '|': '', '(': ',', ')': ',', '[': ',', ']': ',', '{': '', '}': '' };
  // le stesse parole nelle altre lingue: stanno qui, non nel dizionario, perché «per», «a» e «di» da sole lì vorrebbero dire altro
  const ORD = 'uguale|più|meno|per|diviso|fratto|minore di|maggiore di|minore o uguale a|maggiore o uguale a|diverso da|circa uguale a|più o meno|infinito|freccia|implica|se e solo se|in equilibrio con|appartiene a|unione|intersezione|per ogni|esiste|derivata parziale|nabla|somma|prodotto|integrale|integrale chiuso|primo|limite|frazione:|radice con indice|radice di|di|vettore|medio|stimato|matrice:|da|a|che tende a|al quadrato|al cubo|elevato a|per (limite)'.split('|'), LIN = Object.fromEntries(Object.entries({
    en: 'equals|plus|minus|times|divided by|over|less than|greater than|less than or equal to|greater than or equal to|not equal to|approximately equal to|plus or minus|infinity|arrow|implies|if and only if|in equilibrium with|belongs to|union|intersection|for all|there exists|partial derivative|nabla|sum|product|integral|closed integral|prime|limit|fraction:|root with index|square root of|of|vector|mean|estimated|matrix:|from|to|tends to|squared|cubed|to the power of|as',
    de: 'gleich|plus|minus|mal|geteilt durch|durch|kleiner als|größer als|kleiner oder gleich|größer oder gleich|ungleich|ungefähr gleich|plus minus|unendlich|Pfeil|daraus folgt|genau dann wenn|im Gleichgewicht mit|ist Element von|vereinigt mit|geschnitten mit|für alle|es existiert|partielle Ableitung|Nabla|Summe|Produkt|Integral|geschlossenes Integral|Strich|Grenzwert|Bruch:|Wurzel mit Exponent|Wurzel aus|von|Vektor|Mittelwert|geschätzt|Matrix:|von|bis|gegen|zum Quadrat|hoch drei|hoch|für',
    es: 'igual a|más|menos|por|dividido por|sobre|menor que|mayor que|menor o igual que|mayor o igual que|distinto de|aproximadamente igual a|más menos|infinito|flecha|implica|si y solo si|en equilibrio con|pertenece a|unión|intersección|para todo|existe|derivada parcial|nabla|suma|producto|integral|integral cerrada|prima|límite|fracción:|raíz con índice|raíz de|de|vector|medio|estimado|matriz:|de|a|tiende a|al cuadrado|al cubo|elevado a|cuando',
    pt: 'igual a|mais|menos|vezes|dividido por|sobre|menor que|maior que|menor ou igual a|maior ou igual a|diferente de|aproximadamente igual a|mais ou menos|infinito|seta|implica|se e somente se|em equilíbrio com|pertence a|união|interseção|para todo|existe|derivada parcial|nabla|soma|produto|integral|integral fechada|linha|limite|fração:|raiz com índice|raiz de|de|vetor|médio|estimado|matriz:|de|a|tende a|ao quadrado|ao cubo|elevado a|quando',
    fr: 'égale|plus|moins|fois|divisé par|sur|inférieur à|supérieur à|inférieur ou égal à|supérieur ou égal à|différent de|environ égal à|plus ou moins|infini|flèche|implique|si et seulement si|en équilibre avec|appartient à|union|intersection|pour tout|il existe|dérivée partielle|nabla|somme|produit|intégrale|intégrale fermée|prime|limite|fraction :|racine d\u2019indice|racine de|de|vecteur|moyen|estimé|matrice :|de|à|tend vers|au carré|au cube|puissance|quand' }).map(([k, v]) => [k, new Map(v.split('|').map((x, i) => [ORD[i], x]))]));
  function voce(f, lingua) {
    const M = LIN[lingua], T = x => (M ? M.get(x) : x.replace(' (limite)', '')) || ''; const corto = n => /^[\p{L}\d.,]+$/u.test(riga(n));
    const d = n => { if (!n) return ''; if (n.k === 't') return PAROLE[n.v] != null ? (PAROLE[n.v] && PAROLE[n.v] !== ',' ? T(PAROLE[n.v]) : PAROLE[n.v]) : n.v === 'lim' ? T('limite') : n.v; if (n.k === 'g') { let o = '', p = null; for (const x of n.L) { const t = d(x); o += (p && p.k === 't' && x.k === 't' && p.mr ? '' : ' ') + t; p = x; } return o.trim(); }
      if (n.k === 'fr') return corto(n.a) && corto(n.b) ? `${d(n.a)} ${T('fratto')} ${d(n.b)}` : `${T('frazione:')} ${d(n.a)}, ${T('fratto')} ${d(n.b)}, `; if (n.k === 'rad') return `${n.n ? T('radice con indice') + ' ' + d(n.n) + ' ' + T('di') : T('radice di')} ${d(n.a)}${corto(n.a) ? '' : ','}`; if (n.k === 'cop') return d(n.a) + ' ' + T({ vec: 'vettore', bar: 'medio', overline: 'medio', hat: 'stimato', widehat: 'stimato' }[n.n] || '');
      if (n.k === 'mat') return (n.casi || n.nudo ? '' : T('matrice:') + ' ') + n.R.map(r => r.map(d).join(', ')).join('; '); if (n.k === 'sc') { const b = riga(n.b), s = n.su && riga(n.su); if (/^[∑∏∫∮]$/.test(b)) return `${d(n.b)}${n.gi ? ' ' + T('da') + ' ' + d(n.gi) : ''}${n.su ? ' ' + T('a') + ' ' + d(n.su) : ''} ${T('di')}`; if (b === 'lim') return `${T('limite')} ${T('per (limite)')} ${d(n.gi).replace(T('freccia'), T('che tende a'))} ${T('di')}`;
        return d(n.b) + (n.gi ? ' ' + d(n.gi) : '') + (s ? ' ' + (s === '2' ? T('al quadrato') : s === '3' ? T('al cubo') : /^′+$/.test(s) ? d(n.su) : /^\d*[+−]$/.test(s) ? d(n.su) : T('elevato a') + ' ' + d(n.su)) : ''); } return ''; };
    return d(leggi(f)).replace(/\s*,(\s*,)+/g, ',').replace(/\s+([,;])/g, '$1').replace(/\s{2,}/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '');
  }
  const daLeggere = (t, lingua) => (String(t || '').includes('$') ? pezzi(t).map(x => (x.t != null ? x.t : ' ' + voce(x.f, lingua) + ' ')).join('').replace(/ {2,}/g, ' ') : String(t == null ? '' : t));
  /* ---------- MathML e Word ---------- */
  const K = k => k || (W && W.katex) || MA.K || null, H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function mathml(f, blocco, k) { const r = MA.disegna(f, blocco, K(k)); if (!r.html) return ''; const m = /<math[\s\S]*<\/math>/.exec(r.html); return m ? m[0].replace(/<annotation[\s\S]*?<\/annotation>/g, '') : ''; }
  // testo → HTML da stampare: le formule in MathML, il resto ripulito con «esc»
  const inHtml = (t, esc, k) => (String(t || '').includes('$') ? pezzi(t).map(x => { if (x.t != null) return (esc || H)(x.t); const m = mathml(x.f, x.blocco, k); return m ? (x.blocco ? `<span style="display:block;text-align:center;margin:.5em 0">${m}</span>` : m) : (esc || H)(t.slice(x.da, x.a)); }).join('') : (esc || H)(t == null ? '' : t));
  // l'XML di KaTeX è sempre ben fatto: basta un lettore piccolo
  function xml(s) { const R = { n: '', a: {}, c: [] }, P = [R], re = /<(\/?)([\w:]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g; let m; const de = t => t.replace(/&#x([0-9a-f]+);/gi, (q, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&#(\d+);/g, (q, x) => String.fromCodePoint(+x)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); while ((m = re.exec(s))) { const su = P[P.length - 1]; if (m[5] != null) { su.c.push(de(m[5])); continue; } if (m[1]) { P.pop(); continue; } const e = { n: m[2], a: Object.fromEntries([...m[3].matchAll(/([\w:-]+)="([^"]*)"/g)].map(x => [x[1], de(x[2])])), c: [] }; su.c.push(e); if (!m[4]) P.push(e); } return R; }
  function omml(f, blocco, k) {
    const m = mathml(f, blocco, k); if (!m) return ''; let bene = true; const E = n => n.c.filter(x => typeof x === 'object'), tx = n => n.c.map(x => (typeof x === 'string' ? x : tx(x))).join(''), g = (t, x) => `<m:${t}>${x}</m:${t}>`;
    const r = (t, dritto) => (t ? `<m:r>${dritto ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : ''}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${H(t)}</m:t></m:r>` : ''), pulito = t => t.replace(/[\u2061-\u2064\u200b]/g, '');
    const fence = x => x && x.n === 'mo' && x.a.fence === 'true', grande = x => { const t = pulito(tx(x)).trim(); return /^[∑∏⋃⋂]$|^(lim|max|min|sup|inf|lim sup|lim inf)$/.test(t); };
    const figli = n => { const L = E(n); if (L.length > 1 && fence(L[0]) && fence(L[L.length - 1])) return `<m:d><m:dPr><m:begChr m:val="${H(pulito(tx(L[0])))}"/><m:endChr m:val="${H(pulito(tx(L[L.length - 1])))}"/></m:dPr>${g('e', L.slice(1, -1).map(v).join(''))}</m:d>`; return L.map(v).join(''); };
    const ACC = { '^': '̂', 'ˆ': '̂', '~': '̃', '˜': '̃', '→': '⃗', '⃗': '⃗', '˙': '̇', '¨': '̈' };
    function v(n) {
      const L = E(n); switch (n.n) {
        case 'math': case 'semantics': case 'mrow': case 'mstyle': case 'mpadded': case 'menclose': return figli(n);
        case 'mi': return r(pulito(tx(n)), n.a.mathvariant === 'normal' || tx(n).length > 1); case 'mn': case 'mo': return r(pulito(tx(n)), 1); case 'mtext': return r(pulito(tx(n)), 1); case 'mspace': return n.a.linebreak ? '' : r(' ', 1); case 'mphantom': case 'annotation': return '';
        case 'mfrac': return `<m:f>${n.a.linethickness === '0px' ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : ''}${g('num', v(L[0]))}${g('den', v(L[1]))}</m:f>`;
        case 'msqrt': return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>${g('e', figli(n))}</m:rad>`; case 'mroot': return `<m:rad>${g('deg', v(L[1]))}${g('e', v(L[0]))}</m:rad>`;
        case 'msup': return `<m:sSup>${g('e', v(L[0]))}${g('sup', v(L[1]))}</m:sSup>`; case 'msub': return grande(L[0]) ? `<m:limLow>${g('e', v(L[0]))}${g('lim', v(L[1]))}</m:limLow>` : `<m:sSub>${g('e', v(L[0]))}${g('sub', v(L[1]))}</m:sSub>`;
        case 'msubsup': return `<m:sSubSup>${g('e', v(L[0]))}${g('sub', v(L[1]))}${g('sup', v(L[2]))}</m:sSubSup>`;
        case 'munder': return `<m:limLow>${g('e', v(L[0]))}${g('lim', v(L[1]))}</m:limLow>`; case 'munderover': return `<m:limUpp>${g('e', `<m:limLow>${g('e', v(L[0]))}${g('lim', v(L[1]))}</m:limLow>`)}${g('lim', v(L[2]))}</m:limUpp>`;
        case 'mover': { const a = pulito(tx(L[1])); if (/^[ˉ¯‾―]$/.test(a)) return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr>${g('e', v(L[0]))}</m:bar>`; if (ACC[a]) return `<m:acc><m:accPr><m:chr m:val="${ACC[a]}"/></m:accPr>${g('e', v(L[0]))}</m:acc>`; return `<m:limUpp>${g('e', v(L[0]))}${g('lim', v(L[1]))}</m:limUpp>`; }
        case 'mtable': { const R = L.map(E), nc = Math.max(1, ...R.map(x => x.length)); return `<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${nc}"/><m:mcJc m:val="center"/></m:mcPr></m:mc></m:mcs></m:mPr>${R.map(x => g('mr', Array.from({ length: nc }, (_, i) => g('e', x[i] ? figli(x[i]) : '')).join(''))).join('')}</m:m>`; }
        default: bene = false; return '';
      }
    }
    const x = xml(m).c.map(y => (typeof y === 'object' ? v(y) : '')).join(''); return bene && x ? (blocco ? `<m:oMathPara><m:oMath>${x}</m:oMath></m:oMathPara>` : `<m:oMath>${x}</m:oMath>`) : '';
  }
  /* ---------- Anki ---------- */
  const DS = '\\displaystyle ', fra = (f, blocco) => { f = f.trim().replace(/\n\s*\n/g, '\n'); if (!f) return ''; if (blocco && !f.includes('$')) return `$$${f}$$`; f = f.replace(/\n/g, ' '); return MA.ce(`$${f}$`) && MA.formule(`$${f}$`)[0] === f ? `$${f}$` : `$${DS}${f}$`; };
  const versoAnki = t => (String(t || '').includes('$') ? pezzi(t).map(x => (x.t != null ? x.t : x.blocco ? `\\[${x.f}\\]` : `\\(${x.f.startsWith(DS) ? x.f.slice(DS.length) : x.f}\\)`)).join('') : String(t == null ? '' : t));
  const daAnki = t => String(t == null ? '' : t).replace(/\\\[([\s\S]{1,2000}?)\\\]/g, (m, f) => fra(f, true) || m).replace(/\\\(([\s\S]{1,2000}?)\\\)/g, (m, f) => fra(f, false) || m).replace(/\[\$\$\]([\s\S]{1,2000}?)\[\/\$\$\]/g, (m, f) => fra(f, true) || m).replace(/\[\$\]([\s\S]{1,2000}?)\[\/\$\]/g, (m, f) => fra(f, false) || m).replace(/\[latex\]\s*(\$\$?[\s\S]{1,2000}?\$\$?)\s*\[\/latex\]/gi, '$1');
  /* ---------- Markdown: la formula esce prima e rientra dopo ---------- */
  function proteggi(t) {
    const L = []; const o = String(t || '').split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((p, i) => { if (i % 2) return p; return MA.spezza(daAnki(p)).map(x => (x.t != null ? x.t : (L.push(x), `\uE0F0${L.length - 1}\uE0F1`))).join(''); }).join(''); return { t: o, L };
  }
  function rimetti(radice, L, k) {
    if (!L.length) return; const D = radice.ownerDocument || W.document, w = D.createTreeWalker(radice, 4), N = []; while (w.nextNode()) if (w.currentNode.nodeValue.includes('\uE0F0')) N.push(w.currentNode);
    for (const n of N) { const fr = D.createDocumentFragment(); n.nodeValue.split(/\uE0F0(\d+)\uE0F1/).forEach((p, i) => { if (!(i % 2)) { if (p) fr.appendChild(D.createTextNode(p)); return; } const x = L[+p], m = x && mathml(x.f, x.blocco, k), s = D.createElement('span'); if (m) { s.className = 'fmm'; s.style.cssText = x.blocco ? 'display:block;text-align:center;margin:.6em 0;overflow-x:auto;overflow-y:hidden' : 'display:inline-block;max-width:100%;overflow-x:auto;overflow-y:hidden;vertical-align:middle'; s.innerHTML = m; } else s.textContent = x ? (x.blocco ? `$$${x.f}$$` : `$${x.f}$`) : ''; fr.appendChild(s); }); n.parentNode.replaceChild(fr, n); }
  }
  // le risposte strutturate dell'IA: \(…\) diventa $…$, e si aggiustano i comandi che il JSON ha mangiato («\frac» letto come un a capo di pagina più «rac»)
  const MANGIATI = [[/\f(?=rac|orall|lat)/g, '\\f'], [/\t(?=imes|ext|heta|au\b|an\b|o\b|frac|ilde|riangle)/g, '\\t'], [/[\b](?=eta|ar\b|egin|inom|ig|ullet|oldsymbol)/g, '\\b'], [/\r(?=ight|ho\b|angle|m\b)/g, '\\r'], [/\n(?=abla|eq\b|u\b|otin|eg\b)/g, '\\n']];
  const ripara = f => MANGIATI.reduce((t, [r, v]) => t.replace(r, v), f);
  function daIA(v, n) {
    if (typeof v === 'string') return /[$\\]/.test(v) ? daAnki(v.replace(/\\\([\s\S]{1,2000}?\\\)|\\\[[\s\S]{1,2000}?\\\]|\$\$[^$]{1,2000}\$\$|\$[^$]{1,2000}\$/g, ripara)) : v;
    if (!v || typeof v !== 'object' || (n || 0) > 20) return v; if (Array.isArray(v)) return v.map(x => daIA(x, (n || 0) + 1)); return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, daIA(x, (n || 0) + 1)]));
  }
  // lo stesso testo senza i segni di Markdown, con le formule intatte: f riceve il testo con i segnaposto
  const intorno = (t, f) => { const p = proteggi(t), giu = v => typeof v === 'string' ? v.replace(/\uE0F0(\d+)\uE0F1/g, (m, i) => { const x = p.L[+i]; return x ? (x.blocco ? `$$${x.f}$$` : `$${x.f}$`) : ''; }) : Array.isArray(v) ? v.map(giu) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, giu(x)])) : v; return giu(f(p.t)); };
  return { leggi, pezzi, daIA, intorno, lineare, inRiga, voce, daLeggere, mathml, inHtml, omml, versoAnki, daAnki, proteggi, rimetti, PAROLE, ORD, LIN };
});
