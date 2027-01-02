/* Gli schemi fuori e dentro l'app (docs/STRUTTURA.md, «Schemi»). Modulo puro.
   pagine(s) divide un foglio grande in pagine A4; stampa(s, o) fa la pagina web da cui esce il PDF, su un foglio o su molti.
   fuori(s, immagini) è quello che viaggia nel File di Memoria: le forme e le immagini rimpicciolite, mai i collegamenti ai tuoi file;
   dentro(x) lo rilegge ripulito. svgPulito(testo, DOMParser) accetta solo disegno: niente codice, niente indirizzi, niente rete. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./schemi')); else root.SCHEMIFILE = f(root.SCHEMI); })(typeof self !== 'undefined' ? self : this, function (SC) {
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  // l'area utile di un A4 con 10 mm di margine, in punti di schermo (96 per pollice); in alto resta il posto per il numero
  const LATO = 277 / 25.4 * 96, CORTO = 180 / 25.4 * 96, SOPRA = 24, MAXP = 24, DATI = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  function pagine(s) {
    const b = SC.riquadro(s.L || []), m = 20, B = { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }, prova = (or, k) => { const w = (or ? LATO : CORTO) / k, h = (or ? CORTO : LATO) / k; return { or, k, w, h, c: Math.max(1, Math.ceil((B.w - SOPRA) / (w - SOPRA))), r: Math.max(1, Math.ceil((B.h - SOPRA) / (h - SOPRA))) }; };
    let k = 1, p; for (;;) { const a = prova(1, k), c = prova(0, k); p = a.c * a.r <= c.c * c.r ? a : c; if (p.c * p.r <= MAXP) break; k *= .9; }
    // il disegno sta al centro dei fogli; ogni foglio ripete un bordo di quello prima, per incollarli
    const tw = p.w + (p.c - 1) * (p.w - SOPRA), th = p.h + (p.r - 1) * (p.h - SOPRA), x0 = B.x - (tw - B.w) / 2, y0 = B.y - (th - B.h) / 2, o = [];
    for (let r = 0; r < p.r; r++) for (let c = 0; c < p.c; c++) o.push({ x: x0 + c * (p.w - SOPRA), y: y0 + r * (p.h - SOPRA), w: p.w, h: p.h, r: r + 1, c: c + 1 }); return { fogli: o, or: p.or, righe: p.r, colonne: p.c, k: p.k };
  }
  const testa = (n, or, lingua) => `<!DOCTYPE html><html lang="${/^[a-z]{2}$/.test(lingua || '') ? lingua : 'it'}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>${H(n)}</title><style>@page{size:A4 ${or ? 'landscape' : 'portrait'};margin:10mm}*{box-sizing:border-box}html,body{margin:0;background:#fff;color:#111;font:10pt system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.f{width:${or ? 277 : 190}mm;height:${or ? 189 : 276}mm;break-after:page;overflow:hidden;display:flex;flex-direction:column}.f:last-child{break-after:auto}.f p{margin:0;height:7mm;flex:none}.f svg{flex:1;min-height:0;width:100%;height:auto;display:block}</style></head><body>`;
  // o: { molti, mis, img, lingua, dice: (r, c) → la scritta in cima al foglio }
  function stampa(s, o) {
    o = o || {}; const x = { tema: 'chiaro', mis: o.mis, img: o.img, sfondo: false }; if (!o.molti) { const b = SC.riquadro(s.L), or = b.w >= b.h ? 1 : 0; return testa(s.n, or, o.lingua) + `<div class="f"><p><b>${H(s.n)}</b></p>${SC.svg(s, x)}</div></body></html>`; }
    const P = pagine(s); return testa(s.n, P.or, o.lingua) + P.fogli.map(f => `<div class="f"><p>${H(s.n)} · ${H(o.dice ? o.dice(f.r, f.c) : f.r + '.' + f.c)}</p>${SC.svg(s, Object.assign({ zona: f }, x))}</div>`).join('') + '</body></html>';
  }
  function fuori(s, imm) { const { ex, at, ts, mod, arg, ...v } = SC.pulisci(s), I = {}; v.L = v.L.map(e => { const { al, ...r } = e; if (r.f === 'img') { const u = ogg(imm)[r.p]; if (u && DATI.test(u)) I[r.p] = u; } return r; }); return Object.assign(v, Object.keys(I).length ? { imm: I } : {}); }
  function dentro(x) { const o = ogg(x), s = SC.pulisci(Object.assign({}, o, { ex: '', mod: 0, arg: '' })), imm = {}; s.L = s.L.map(e => { const { al, ...r } = e; return r; }); for (const e of s.L) if (e.f === 'img') { const u = ogg(o.imm)[e.p]; if (typeof u === 'string' && u.length < 4e6 && DATI.test(u)) imm[e.p] = u; } return { s, imm }; }
  // senza immagini, per una lezione: un disegno leggero, che si vede anche a chi lo riceve
  const leggero = s => { const v = fuori(s); v.L = v.L.filter(e => e.f !== 'img'); const ids = new Set(v.L.map(e => e.id)); v.L = v.L.filter(e => e.k !== 'l' || [e.da, e.a].every(p => Array.isArray(p) || ids.has(p))); return v; };

  /* ---------- SVG di fuori ---------- */
  const TAG = new Set('svg g path rect circle ellipse line polyline polygon text tspan defs linearGradient radialGradient stop clipPath mask pattern marker symbol use title desc image style'.split(' ')), BRUTTO = /@import|javascript:|expression\(|url\(\s*(?!["']?#)|\\|<|data:text/i;
  function svgPulito(t, DP) {
    t = String(t || ''); if (t.length > 8e6) return { errore: 'Questo disegno è troppo grande.' }; if (/<!ENTITY/i.test(t)) return { errore: 'Questo disegno contiene codice: non lo apro.' };
    const d = new DP().parseFromString(t.replace(/<!DOCTYPE[^>]*>/i, ''), 'image/svg+xml'), r = d.documentElement; if (!r || r.localName !== 'svg' || d.getElementsByTagName('parsererror').length) return { errore: 'Questo disegno non si apre.' }; let tolte = 0;
    const giro = e => { for (const c of [...e.childNodes]) { if (c.nodeType === 3 || c.nodeType === 4) continue; if (c.nodeType !== 1 || !TAG.has(c.localName) || (c.namespaceURI && c.namespaceURI !== 'http://www.w3.org/2000/svg') || (c.localName === 'style' && BRUTTO.test(c.textContent))) { if (c.nodeType === 1) tolte++; c.remove(); continue; } puli(c); if (c.localName === 'image' && !c.getAttribute('href') && !c.getAttributeNS('http://www.w3.org/1999/xlink', 'href')) { tolte++; c.remove(); continue; } giro(c); } };
    const puli = c => { for (const a of [...c.attributes]) { const n = a.name.toLowerCase(), v = a.value, via = /^on/.test(n) || n === 'src' || (/(^|:)href$/.test(n) ? !(/^#/.test(v) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(v)) : n !== 'xmlns' && !/^xmlns:/.test(n) && BRUTTO.test(v)); if (via) { tolte++; c.removeAttributeNode(a); } } };
    puli(r); giro(r); const num = k => parseFloat(r.getAttribute(k)), vb = (r.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); let w = /%/.test(r.getAttribute('width') || '') ? NaN : num('width'), h = /%/.test(r.getAttribute('height') || '') ? NaN : num('height'); if (!(w > 0 && h > 0)) { w = vb[2] > 0 ? vb[2] : 600; h = vb[3] > 0 ? vb[3] : 400; }
    const k = Math.min(1, 1600 / Math.max(w, h)) * (Math.max(w, h) < 800 ? 2 : 1); if (!r.getAttribute('viewBox')) r.setAttribute('viewBox', `0 0 ${w} ${h}`); r.setAttribute('width', String(Math.round(w * k))); r.setAttribute('height', String(Math.round(h * k))); return { svg: r.outerHTML, tolte };
  }
  return { pagine, stampa, fuori, dentro, leggero, svgPulito, MAXP };
});
