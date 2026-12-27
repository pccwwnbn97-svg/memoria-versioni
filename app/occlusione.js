/* Flashcard con immagini coperte: logica senza pagina (test/occlusione.test.js); l'editor e il ripasso sono in web/occlusioneui.js.
   Un'immagine: { id, alt, w, h, fonte: 'file'|'pdf'|'tavola'|'allen', nome, modo: 'una'|'tutte', rett: [{ id, x, y, w, h, r }], creata }
   x, y, w, h sono frazioni dell'immagine (0-1). Ogni riquadro è una carta con il suo ripasso: codice «occ:<immagine>:<riquadro>».
   Spostare o correggere un riquadro non azzera i ripassi (il codice resta); togliere un riquadro toglie la sua carta.
   Le immagini dell'Allen Institute restano nell'app: non si esportano (condizioni d'uso dell'Allen Institute). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OCC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const FONTI = ['file', 'pdf', 'tavola', 'allen'];
  const MAX_RETT = 60, MIN = 0.01;
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const fr = v => { const x = +v; return isFinite(x) ? Math.max(0, Math.min(1, x)) : 0; };
  const nuovoId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  const idOk = v => /^[a-z0-9]{2,16}$/.test(String(v || ''));

  function pulisciRett(q) {
    if (!q || typeof q !== 'object') return null;
    let x = fr(q.x), y = fr(q.y), w = fr(q.w), h = fr(q.h);
    w = Math.max(MIN, Math.min(w, 1 - x)); h = Math.max(MIN, Math.min(h, 1 - y));
    if (x + w > 1) x = 1 - w; if (y + h > 1) y = 1 - h;
    const o = { id: idOk(q.id) ? q.id : nuovoId(), x: +x.toFixed(4), y: +y.toFixed(4), w: +w.toFixed(4), h: +h.toFixed(4), r: str(q.r, 300) };
    if (q.proposto) o.proposto = true;
    return o;
  }
  function pulisci(o) {
    if (!o || typeof o !== 'object' || !idOk(o.id)) return null;
    return {
      id: o.id, alt: str(o.alt, 500), w: Math.max(1, Math.round(+o.w || 1)), h: Math.max(1, Math.round(+o.h || 1)),
      fonte: FONTI.includes(o.fonte) ? o.fonte : 'file', nome: str(o.nome, 200), modo: o.modo === 'tutte' ? 'tutte' : 'una',
      rett: (Array.isArray(o.rett) ? o.rett : []).map(pulisciRett).filter(Boolean).slice(0, MAX_RETT),
      creata: /^\d{4}-\d{2}-\d{2}$/.test(o.creata || '') ? o.creata : '', ts: Math.max(0, +o.ts || 0),
      ...(typeof o.l === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(o.l) && o.l.length < 400000 ? { l: o.l } : {})
    };
  }
  const chiave = (img, r) => 'occ:' + img + ':' + r;
  const daChiave = k => { const m = /^occ:([a-z0-9]{2,16}):([a-z0-9]{2,16})$/.exec(String(k || '')); return m ? { img: m[1], r: m[2] } : null; };

  // le carte dell'immagine nel mazzo: nuove per i riquadri nuovi, domanda e risposta aggiornate per gli altri (ripassi intatti),
  // tolte per i riquadri tolti. I riquadri proposti e non confermati non diventano carte.
  function sincronizza(cards, img, ex, uid, oggi, domani) {
    const out = Object.assign({}, cards || {}), conti = { nuove: 0, aggiornate: 0, tolte: 0 };
    const tieni = new Set();
    img.rett.forEach((q, i) => {
      if (q.proposto || !q.r) return;
      const k = chiave(img.id, q.id); tieni.add(k);
      const d = { q: `Immagine «${img.alt || img.nome || 'senza titolo'}»: che cosa c'è sotto il riquadro ${i + 1}?`, a: q.r, ex, uid: uid || null, occ: { img: img.id, r: q.id } };
      if (out[k]) { const prima = out[k]; out[k] = Object.assign({}, prima, d); if (prima.a !== d.a || prima.q !== d.q || prima.ex !== d.ex) conti.aggiornate++; }
      else { out[k] = Object.assign({ u: null, step: 0, due: domani, at: oggi }, d); conti.nuove++; }
    });
    for (const k of Object.keys(out)) { const x = daChiave(k); if (x && x.img === img.id && !tieni.has(k)) { delete out[k]; conti.tolte++; } }
    return { cards: out, conti };
  }

  // spostare e ridimensionare con la tastiera (passo in frazioni dell'immagine)
  const muovi = (q, dx, dy) => pulisciRett(Object.assign({}, q, { x: Math.max(0, Math.min(1 - q.w, q.x + dx)), y: Math.max(0, Math.min(1 - q.h, q.y + dy)) }));
  const ridimensiona = (q, dw, dh) => pulisciRett(Object.assign({}, q, { w: q.w + dw, h: q.h + dh }));

  // riquadri proposti dal testo riconosciuto nell'immagine: [{ t, x, y, w, h }] (frazioni, origine in alto a sinistra)
  function proponi(scritte) {
    const S = (Array.isArray(scritte) ? scritte : []).map(s => s && { t: String(s.t || '').replace(/^[\s\-–—•·:/|]+|[\s\-–—•·:/|]+$/g, ''), x: +s.x, y: +s.y, w: +s.w, h: +s.h })
      .filter(s => s && /[\p{L}\p{N}]{2,}/u.test(s.t) && s.w > 0 && s.h > 0).sort((a, b) => a.y - b.y || a.x - b.x);
    // un'etichetta su due righe è una sola parte: righe una sotto l'altra, vicine e allineate, si uniscono
    const U = [];
    for (const s of S) {
      const p = U.find(u => { const gap = s.y - (u.y + u.h), sov = Math.min(u.x + u.w, s.x + s.w) - Math.max(u.x, s.x); return u.righe < 3 && gap > -0.3 * s.h && gap < 0.6 * Math.max(s.h, u.h / u.righe) && sov > 0.5 * Math.min(u.w, s.w) && Math.abs(s.h - u.h / u.righe) < 0.5 * s.h; });
      if (p) { const x2 = Math.max(p.x + p.w, s.x + s.w), y2 = Math.max(p.y + p.h, s.y + s.h); p.t += ' ' + s.t; p.x = Math.min(p.x, s.x); p.y = Math.min(p.y, s.y); p.w = x2 - p.x; p.h = y2 - p.y; p.righe++; }
      else U.push(Object.assign({ righe: 1 }, s));
    }
    const L = U.map(s => pulisciRett({ x: s.x - 0.005, y: s.y - 0.005, w: s.w + 0.01, h: s.h + 0.01, r: str(s.t, 300), proposto: true }));
    // riquadri che si sovrappongono molto: si tiene il primo
    const out = [];
    for (const q of L) if (!out.some(p => { const ix = Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)), iy = Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y)); return ix * iy > 0.5 * Math.min(p.w * p.h, q.w * q.h); })) out.push(q);
    return out.slice(0, MAX_RETT);
  }

  // ritaglio da una pagina del PDF: riquadro in frazioni della pagina → pixel della pagina disegnata
  function ritaglio(box, W, H) {
    const x = Math.round(fr(box.x) * W), y = Math.round(fr(box.y) * H);
    const w = Math.max(1, Math.min(W - x, Math.round(fr(box.w) * W))), h = Math.max(1, Math.min(H - y, Math.round(fr(box.h) * H)));
    return { x, y, w, h };
  }
  // dimensioni ridotte (lato lungo al massimo «lato»)
  function riduci(w, h, lato) { const k = Math.min(1, lato / Math.max(w, h)); return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }; }
  const esportabile = img => !!img && img.fonte !== 'allen';

  return { FONTI, MAX_RETT, nuovoId, pulisci, pulisciRett, chiave, daChiave, sincronizza, muovi, ridimensiona, proponi, ritaglio, riduci, esportabile };
});
